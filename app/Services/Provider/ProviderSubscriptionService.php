<?php

namespace App\Services\Provider;

use App\Exceptions\ToloApiException;
use App\Models\ProviderProfile;
use App\Models\ProviderSubscription;
use App\Models\SubscriptionPayment;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use App\Models\User;
use Illuminate\Support\Str;

class ProviderSubscriptionService
{
    public const PAYMENT_WALLET = 'wallet';

    public const PAYMENT_TELEBIRR = 'telebirr';

    public const PAYMENT_BANK = 'bank_transfer';

    public const PAYMENT_MANUAL = 'manual';

    public function __construct(
        protected \App\Services\Loyalty\LoyaltyService $loyalty,
        protected ProviderWalletService $wallet,
    ) {}

    public function plans(User $user): array
    {
        $free = config('tolo_subscriptions.free_bookings', 0);
        $plans = config('tolo_subscriptions.plans', []);
        $walletSummary = $this->wallet->summary($user);

        return [
            'free_bookings_limit' => $free,
            'wallet_balance_etb' => (float) $walletSummary['balance_etb'],
            'payment_methods' => $this->paymentMethodsPayload(),
            'plans' => collect($plans)->map(fn ($p, $key) => [
                'id' => $key,
                'label' => $p['label'],
                'amount_etb' => (float) $p['amount_etb'],
                'days' => (int) $p['days'],
                'rank' => (int) ($p['rank'] ?? 0),
                'period_label' => $p['period_label'] ?? '',
                'features' => array_values($p['features'] ?? []),
                'is_premium' => $key !== 'basic',
            ])->values()->all(),
        ];
    }

    public function status(User $user): array
    {
        $profile = $this->profile($user);

        if (Schema::hasTable('provider_subscriptions')) {
            try {
                $this->expireSubscriptionsIfNeeded($user);
            } catch (\Throwable $e) {
                Log::warning('subscription status: expireSubscriptionsIfNeeded failed', [
                    'user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $active = Schema::hasTable('provider_subscriptions')
            ? $this->activeSubscription($user)
            : null;
        $pending = Schema::hasTable('provider_subscriptions')
            ? $this->pendingSubscription($user)
            : null;
        $tier = $this->currentTierKey($user, $active);
        $tierMeta = $this->planMeta($tier);
        $freeLimit = (int) config('tolo_subscriptions.free_bookings', 0);
        $freeUsed = Schema::hasColumn('provider_profiles', 'free_bookings_used')
            ? (int) ($profile->free_bookings_used ?? 0)
            : 0;
        $freeRemaining = max(0, $freeLimit - $freeUsed);
        $walletSummary = $this->wallet->summary($user);

        return [
            'free_bookings_limit' => $freeLimit,
            'free_bookings_used' => $freeUsed,
            'free_bookings_remaining' => $freeRemaining,
            'requires_subscription' => $active === null && $tier === 'basic',
            'can_accept_jobs' => $active !== null || $tier === 'basic',
            'wallet_balance_etb' => (float) $walletSummary['balance_etb'],
            'subscription_tier' => $tier,
            'subscription_tier_label' => $tierMeta['label'] ?? ucfirst($tier),
            'tier_features' => array_values($tierMeta['features'] ?? []),
            'is_featured' => Schema::hasColumn('provider_profiles', 'is_featured')
                ? (bool) $profile->is_featured
                : false,
            'current_subscription' => $active ? $this->subscriptionPayload($active) : null,
            'pending_subscription' => $pending ? $this->subscriptionPayload($pending) : null,
            'kyc_status' => Schema::hasColumn('provider_profiles', 'kyc_status')
                ? ($profile->kyc_status ?? 'none')
                : 'none',
            'is_verified_badge' => Schema::hasColumn('provider_profiles', 'is_verified_badge')
                ? (bool) $profile->is_verified_badge
                : false,
        ];
    }

    public function subscribe(
        User $user,
        string $planKey,
        string $paymentMethod,
        ?string $externalReference = null,
    ): array {
        $this->expireSubscriptionsIfNeeded($user);

        $plans = config('tolo_subscriptions.plans', []);
        if (! isset($plans[$planKey])) {
            throw new ToloApiException('Invalid subscription plan', 422);
        }

        $methods = config('tolo_subscriptions.payment_methods', []);
        if ($planKey !== 'basic' && ! isset($methods[$paymentMethod])) {
            throw new ToloApiException('Invalid payment method', 422);
        }

        $plan = $plans[$planKey];
        $amount = (float) $plan['amount_etb'];
        $days = (int) $plan['days'];
        $planLabel = $plan['label'] ?? $planKey;
        $paymentRef = 'SUB-'.Str::upper(Str::random(10));

        if ($planKey === 'basic') {
            return $this->activatePlan($user, $planKey, $amount, $days, self::PAYMENT_WALLET, $paymentRef, null, 'completed');
        }

        if (in_array($paymentMethod, [self::PAYMENT_TELEBIRR, self::PAYMENT_BANK, self::PAYMENT_MANUAL], true)) {
            if (empty(trim((string) $externalReference))) {
                throw new ToloApiException(
                    'Enter your payment reference or transaction ID.',
                    422
                );
            }
        }

        if ($paymentMethod === self::PAYMENT_WALLET) {
            $this->wallet->debitForSubscription($user, $amount, $paymentRef, $planLabel);

            return $this->activatePlan(
                $user,
                $planKey,
                $amount,
                $days,
                $paymentMethod,
                $paymentRef,
                $externalReference,
                'completed',
            );
        }

        return $this->createPendingSubscription(
            $user,
            $planKey,
            $amount,
            $days,
            $paymentMethod,
            $paymentRef,
            $externalReference,
        );
    }

    public function history(User $user): array
    {
        $subs = ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (ProviderSubscription $s) => $this->subscriptionPayload($s))
            ->values()
            ->all();

        $payments = SubscriptionPayment::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(50)
            ->get()
            ->map(fn (SubscriptionPayment $p) => $this->paymentPayload($p))
            ->values()
            ->all();

        return [
            'subscriptions' => $subs,
            'payments' => $payments,
        ];
    }

    public function assertCanAcceptJob(User $user): void
    {
        try {
            if (! $this->status($user)['can_accept_jobs']) {
                throw new ToloApiException(
                    'Subscribe to a plan to accept job requests.',
                    402
                );
            }
        } catch (ToloApiException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::warning('assertCanAcceptJob: subscription schema incomplete, allowing accept', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function recordFreeBookingUsed(User $user): void
    {
        if (! Schema::hasColumn('provider_profiles', 'free_bookings_used')) {
            return;
        }

        $profile = $this->profile($user);
        if ($this->activeSubscription($user)) {
            return;
        }

        $limit = (int) config('tolo_subscriptions.free_bookings', 0);
        if ($limit > 0 && $profile->free_bookings_used < $limit) {
            $profile->increment('free_bookings_used');
        }
    }

    public function approvePendingPayment(SubscriptionPayment $payment): array
    {
        if ($payment->status !== 'pending') {
            throw new ToloApiException('Payment is not pending', 422);
        }

        $user = $payment->user;
        if (! $user) {
            throw new ToloApiException('User not found', 404);
        }

        $subscription = ProviderSubscription::query()->find($payment->subscription_id);
        if (! $subscription || $subscription->status !== 'pending') {
            throw new ToloApiException('Pending subscription not found', 404);
        }

        $plans = config('tolo_subscriptions.plans', []);
        $planKey = $subscription->plan;
        if (! isset($plans[$planKey])) {
            throw new ToloApiException('Invalid plan on subscription', 422);
        }

        $days = (int) $plans[$planKey]['days'];

        ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->whereIn('status', ['active', 'pending'])
            ->where('id', '!=', $subscription->id)
            ->update(['status' => 'replaced']);

        $starts = now();
        $ends = now()->addDays($days);

        $subscription->update([
            'status' => 'active',
            'starts_at' => $starts,
            'ends_at' => $ends,
        ]);

        $payment->update([
            'status' => 'completed',
            'note' => 'Approved by admin',
        ]);

        $this->applyTierToProfile($user, $planKey);
        $this->loyalty->onSubscriptionPurchased($user);

        return [
            'ok' => true,
            'subscription' => $this->subscriptionPayload($subscription->fresh()),
            'payment' => $this->paymentPayload($payment->fresh()),
        ];
    }

    public function rejectPendingPayment(SubscriptionPayment $payment, ?string $note = null): array
    {
        if ($payment->status !== 'pending') {
            throw new ToloApiException('Payment is not pending', 422);
        }

        $subscription = ProviderSubscription::query()->find($payment->subscription_id);
        if ($subscription && $subscription->status === 'pending') {
            $subscription->update(['status' => 'cancelled']);
        }

        $payment->update([
            'status' => 'failed',
            'note' => $note ?: 'Rejected by admin',
        ]);

        return ['ok' => true];
    }

    public function tierRankForProfile(ProviderProfile $profile): int
    {
        $tier = $profile->subscription_tier ?? 'basic';
        $meta = $this->planMeta($tier);

        return (int) ($meta['rank'] ?? 0);
    }

    protected function activatePlan(
        User $user,
        string $planKey,
        float $amount,
        int $days,
        string $paymentMethod,
        string $paymentRef,
        ?string $externalReference,
        string $paymentStatus,
    ): array {
        ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->whereIn('status', ['active', 'pending'])
            ->update(['status' => 'replaced']);

        $starts = now();
        $ends = now()->addDays($days);

        $subscription = ProviderSubscription::query()->create([
            'user_id' => $user->id,
            'plan' => $planKey,
            'status' => 'active',
            'amount_etb' => $amount,
            'starts_at' => $starts,
            'ends_at' => $ends,
        ]);

        $payment = null;
        if ($amount > 0) {
            $payment = SubscriptionPayment::query()->create([
                'user_id' => $user->id,
                'subscription_id' => $subscription->id,
                'plan' => $planKey,
                'payment_method' => $paymentMethod,
                'amount_etb' => $amount,
                'status' => $paymentStatus,
                'reference' => $paymentRef,
                'external_reference' => $externalReference,
                'note' => $paymentStatus === 'completed' ? null : 'Awaiting verification',
            ]);
            if ($paymentStatus === 'completed') {
                $this->loyalty->onSubscriptionPurchased($user);
            }
        }

        $this->applyTierToProfile($user, $planKey);

        return [
            'ok' => true,
            'message' => 'Subscription activated successfully.',
            'subscription' => $this->subscriptionPayload($subscription),
            'payment' => $payment ? $this->paymentPayload($payment) : null,
            'payment_instructions' => null,
            'status' => $this->status($user),
        ];
    }

    protected function createPendingSubscription(
        User $user,
        string $planKey,
        float $amount,
        int $days,
        string $paymentMethod,
        string $paymentRef,
        ?string $externalReference,
    ): array {
        $subscription = ProviderSubscription::query()->create([
            'user_id' => $user->id,
            'plan' => $planKey,
            'status' => 'pending',
            'amount_etb' => $amount,
            'starts_at' => now(),
            'ends_at' => now()->addDays($days),
        ]);

        $payment = SubscriptionPayment::query()->create([
            'user_id' => $user->id,
            'subscription_id' => $subscription->id,
            'plan' => $planKey,
            'payment_method' => $paymentMethod,
            'amount_etb' => $amount,
            'status' => 'pending',
            'reference' => $paymentRef,
            'external_reference' => $externalReference,
            'note' => 'Pending payment verification',
        ]);

        $methodConfig = config("tolo_subscriptions.payment_methods.{$paymentMethod}", []);

        return [
            'ok' => true,
            'message' => 'Payment submitted. Your subscription will activate after verification (usually within 24 hours).',
            'subscription' => $this->subscriptionPayload($subscription),
            'payment' => $this->paymentPayload($payment),
            'payment_instructions' => [
                'method' => $paymentMethod,
                'label' => $methodConfig['label'] ?? $paymentMethod,
                'reference' => $paymentRef,
                'amount_etb' => $amount,
                'instructions' => $methodConfig['instructions'] ?? '',
                'bank_name' => $methodConfig['bank_name'] ?? null,
                'account_name' => $methodConfig['account_name'] ?? null,
                'account_number' => $methodConfig['account_number'] ?? null,
                'merchant_number' => $methodConfig['merchant_number'] ?? null,
            ],
            'status' => $this->status($user),
        ];
    }

    protected function paymentMethodsPayload(): array
    {
        $methods = config('tolo_subscriptions.payment_methods', []);

        return collect($methods)->map(fn ($m, $key) => [
            'id' => $key,
            'label' => $m['label'] ?? $key,
            'description' => $m['description'] ?? '',
            'instant' => (bool) ($m['instant'] ?? false),
            'bank_name' => $m['bank_name'] ?? null,
            'account_name' => $m['account_name'] ?? null,
            'account_number' => $m['account_number'] ?? null,
            'merchant_number' => $m['merchant_number'] ?? null,
            'instructions' => $m['instructions'] ?? '',
        ])->values()->all();
    }

    protected function expireSubscriptionsIfNeeded(User $user): void
    {
        if (! Schema::hasTable('provider_subscriptions')) {
            return;
        }

        ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->where('ends_at', '<=', now())
            ->update(['status' => 'expired']);

        if ($this->activeSubscription($user) === null) {
            $this->applyTierToProfile($user, 'basic');
        }
    }

    protected function activeSubscription(User $user): ?ProviderSubscription
    {
        return ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->where('ends_at', '>', now())
            ->orderByDesc('ends_at')
            ->first();
    }

    protected function pendingSubscription(User $user): ?ProviderSubscription
    {
        return ProviderSubscription::query()
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->first();
    }

    protected function currentTierKey(User $user, ?ProviderSubscription $active): string
    {
        if ($active !== null) {
            return $active->plan;
        }

        return 'basic';
    }

    protected function applyTierToProfile(User $user, string $planKey): void
    {
        $profile = $this->profile($user);
        $meta = $this->planMeta($planKey);
        $updates = [];

        if (Schema::hasColumn('provider_profiles', 'subscription_tier')) {
            $updates['subscription_tier'] = $planKey;
        }
        if (Schema::hasColumn('provider_profiles', 'is_featured')) {
            $updates['is_featured'] = (bool) ($meta['featured_profile'] ?? false);
        }

        if ($updates !== []) {
            $profile->update($updates);
        }
    }

    protected function planMeta(string $planKey): array
    {
        $plans = config('tolo_subscriptions.plans', []);

        return $plans[$planKey] ?? $plans['basic'] ?? [];
    }

    protected function profile(User $user): ProviderProfile
    {
        $profile = $user->providerProfile;
        if (! $profile) {
            throw new ToloApiException('Provider profile not found', 403);
        }

        return $profile;
    }

    protected function subscriptionPayload(ProviderSubscription $sub): array
    {
        $meta = $this->planMeta($sub->plan);

        return [
            'id' => $sub->id,
            'plan' => $sub->plan,
            'label' => $meta['label'] ?? $sub->plan,
            'status' => $sub->status,
            'amount_etb' => (float) $sub->amount_etb,
            'rank' => (int) ($meta['rank'] ?? 0),
            'period_label' => $meta['period_label'] ?? '',
            'features' => array_values($meta['features'] ?? []),
            'starts_at' => $sub->starts_at?->toIso8601String(),
            'ends_at' => $sub->ends_at?->toIso8601String(),
        ];
    }

    protected function paymentPayload(SubscriptionPayment $payment): array
    {
        $meta = $this->planMeta($payment->plan);
        $methods = config('tolo_subscriptions.payment_methods', []);
        $methodLabel = $methods[$payment->payment_method]['label'] ?? $payment->payment_method;

        return [
            'id' => $payment->id,
            'plan' => $payment->plan,
            'label' => $meta['label'] ?? $payment->plan,
            'amount_etb' => (float) $payment->amount_etb,
            'status' => $payment->status,
            'payment_method' => $payment->payment_method,
            'payment_method_label' => $methodLabel,
            'reference' => $payment->reference,
            'external_reference' => $payment->external_reference,
            'note' => $payment->note,
            'created_at' => $payment->created_at?->toIso8601String(),
        ];
    }
}
