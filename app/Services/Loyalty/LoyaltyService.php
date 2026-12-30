<?php

namespace App\Services\Loyalty;

use App\Exceptions\ToloApiException;
use App\Models\CustomerWallet;
use App\Models\LoyaltyAccount;
use App\Models\LoyaltyRedemption;
use App\Models\LoyaltyReferral;
use App\Models\LoyaltyTransaction;
use App\Models\ProviderSubscription;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\WalletTransaction;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

use App\Services\Support\ToloSchemaRepair;

class LoyaltyService
{
    public function __construct(
        protected ?ToloSchemaRepair $schemaRepair = null,
    ) {
        $this->schemaRepair = $schemaRepair ?? app(ToloSchemaRepair::class);
    }

    public function summary(User $user, ?string $forcedRole = null): array
    {
        try {
            $this->schemaRepair->ensureLoyaltyTables();
        } catch (\Throwable $e) {}

        $role = $forcedRole ?? ($user->isProvider() ? 'provider' : 'customer');
        try {
            $this->ensureNewUserBonus($user, $role);
        } catch (\Throwable $e) {}

        $account = null;
        try {
            $account = $this->account($user, $role);
        } catch (\Throwable $e) {}

        $pointsBalance = (int) ($account->points_balance ?? 0);
        $lifetimePoints = (int) ($account->lifetime_points ?? 0);
        $level = $this->levelFor($role, $lifetimePoints);
        $next = $this->nextLevel($role, $lifetimePoints);
        $pointsToEtb = (float) config("tolo_loyalty.{$role}.points_to_etb_rate", 0.01);
        $minConversion = (int) config("tolo_loyalty.{$role}.min_conversion_points", 100);

        $newUserPts = 0;
        $completedPts = 0;
        $referralPts = 0;
        $cancelPts = 0;
        try {
            $newUserPts = (int) LoyaltyTransaction::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->whereIn('action_type', ['new_user', 'new_user_registration'])
                ->sum('points');

            $completedPts = (int) LoyaltyTransaction::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->whereIn('action_type', ['order_completed', 'job_completed'])
                ->sum('points');

            $referralPts = (int) LoyaltyTransaction::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->whereIn('action_type', ['referral_invite', 'referral_group_reward', 'referral_completed', 'referral_registered'])
                ->sum('points');

            $cancelPts = (int) LoyaltyTransaction::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->where('action_type', 'order_cancelled')
                ->sum('points');
        } catch (\Throwable $e) {}

        $invitedCount = 0;
        try {
            $invitedCount = (int) LoyaltyReferral::query()
                ->where('referrer_user_id', $user->id)
                ->count();
        } catch (\Throwable $e) {}

        $convertedPts = 0;
        try {
            $convertedPts = (int) LoyaltyRedemption::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->sum('points_spent');
        } catch (\Throwable $e) {}

        $referralCode = '';
        try {
            $referralCode = $this->referralCode($user);
        } catch (\Throwable $e) {}

        return [
            'role' => $role,
            'points_balance' => $pointsBalance,
            'lifetime_points' => $lifetimePoints,
            'new_user_points' => $newUserPts,
            'completed_activities_points' => $completedPts,
            'successful_invitations_points' => $referralPts,
            'cancellation_points' => $cancelPts,
            'no_cancellation_points' => 0,
            'submitted_reviews_points' => 0,
            'total_converted_points' => $convertedPts,
            'points_value_etb' => round($pointsBalance * $pointsToEtb, 2),
            'points_to_etb_rate' => $pointsToEtb,
            'min_conversion_points' => $minConversion,
            'level' => $level,
            'next_level' => $next,
            'referral_code' => $referralCode,
            'invited_friends_count' => $invitedCount,
            'is_featured' => (bool) ($account->is_featured ?? false) && (
                ($account->featured_until ?? null) === null || $account->featured_until->isFuture()
            ),
            'featured_until' => $account?->featured_until?->toIso8601String(),
            'subscription_discount_pct' => (int) ($account->subscription_discount_pct ?? 0),
            'earn_rules' => config("tolo_loyalty.{$role}.earn"),
            'rewards' => $this->rewardCatalog($role),
        ];
    }

    public function transactions(User $user, ?string $forcedRole = null, int $limit = 30): array
    {
        $role = $forcedRole ?? ($user->isProvider() ? 'provider' : 'customer');

        $items = LoyaltyTransaction::query()
            ->where('user_id', $user->id)
            ->where('role', $role)
            ->orderByDesc('created_at')
            ->limit(max(1, min($limit, 100)))
            ->get()
            ->map(fn (LoyaltyTransaction $t) => [
                'id' => $t->id,
                'action_type' => $t->action_type,
                'points' => $t->points,
                'description' => $t->description,
                'reference_id' => $t->reference_id,
                'created_at' => $t->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return ['transactions' => $items];
    }

    public function pointsEarnedSince(User $user, string $role, Carbon $since): int
    {
        if (! \Illuminate\Support\Facades\Schema::hasTable('loyalty_transactions')) {
            return 0;
        }

        return (int) LoyaltyTransaction::query()
            ->where('user_id', $user->id)
            ->where('role', $role)
            ->where('points', '>', 0)
            ->where('created_at', '>=', $since)
            ->sum('points');
    }

    public function redeem(User $user, string $rewardCode, ?string $forcedRole = null): array
    {
        $role = $forcedRole ?? ($user->isProvider() ? 'provider' : 'customer');
        $catalog = config("tolo_loyalty.{$role}.rewards", []);

        if (! isset($catalog[$rewardCode])) {
            throw new ToloApiException('Invalid reward', 422);
        }

        $reward = $catalog[$rewardCode];
        $cost = (int) $reward['points'];

        return DB::transaction(function () use ($user, $role, $rewardCode, $reward, $cost) {
            $account = LoyaltyAccount::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->lockForUpdate()
                ->first();

            if (! $account) {
                $account = $this->account($user, $role);
                $account = LoyaltyAccount::query()
                    ->where('id', $account->id)
                    ->lockForUpdate()
                    ->first();
            }

            if ($account->points_balance < $cost) {
                throw new ToloApiException('Not enough loyalty points', 422);
            }

            $account->decrement('points_balance', $cost);

            $metadata = $this->applyReward($user, $role, $rewardCode, $reward);

            LoyaltyRedemption::query()->create([
                'user_id' => $user->id,
                'role' => $role,
                'reward_code' => $rewardCode,
                'points_spent' => $cost,
                'status' => 'completed',
                'metadata' => $metadata,
            ]);

            $this->recordTransaction(
                $user,
                $role,
                'redemption',
                $rewardCode.'_'.now()->timestamp,
                -$cost,
                'Redeemed: '.($reward['label'] ?? $rewardCode),
            );

            return [
                'ok' => true,
                'reward_code' => $rewardCode,
                'points_spent' => $cost,
                'metadata' => $metadata,
                'loyalty' => $this->summary($user, $role),
            ];
        });
    }

    public function ensureNewUserBonus(User $user, string $role): void
    {
        $pts = (int) config("tolo_loyalty.{$role}.earn.new_user", 1);
        if ($pts <= 0) {
            return;
        }

        $alreadyAwarded = LoyaltyTransaction::query()
            ->where('user_id', $user->id)
            ->where('role', $role)
            ->whereIn('action_type', ['new_user', 'new_user_registration'])
            ->exists();

        if (! $alreadyAwarded) {
            $this->award(
                $user,
                $role,
                'new_user_registration',
                'new_user_'.$user->id,
                $pts,
                'Welcome bonus: joined TOLO (+'.$pts.' pt)',
            );
        }
    }

    public function convertToWallet(User $user, int $points, ?string $forcedRole = null): array
    {
        $role = $forcedRole ?? ($user->isProvider() ? 'provider' : 'customer');
        $minPoints = (int) config("tolo_loyalty.{$role}.min_conversion_points", 100);
        $rate = (float) config("tolo_loyalty.{$role}.points_to_etb_rate", 0.01);

        if ($points < $minPoints) {
            $minEtb = round($minPoints * $rate, 2);
            throw new ToloApiException("Minimum conversion is {$minPoints} points ({$minEtb} ETB)", 422);
        }

        return DB::transaction(function () use ($user, $role, $points, $rate) {
            $account = LoyaltyAccount::query()
                ->where('user_id', $user->id)
                ->where('role', $role)
                ->lockForUpdate()
                ->first();

            if (! $account || $account->points_balance < $points) {
                throw new ToloApiException('Insufficient reward points balance', 422);
            }

            $amountEtb = round($points * $rate, 2);

            $account->decrement('points_balance', $points);

            if ($role === 'customer') {
                $wallet = CustomerWallet::query()->firstOrCreate(
                    ['user_id' => $user->id],
                    ['balance_etb' => 0],
                );
                $wallet->increment('balance_etb', $amountEtb);
            } else {
                $wallet = \App\Models\ProviderWallet::query()->firstOrCreate(
                    ['user_id' => $user->id],
                    ['balance_etb' => 0, 'pending_withdrawal_etb' => 0],
                );
                $wallet->increment('balance_etb', $amountEtb);
            }

            $ref = 'REW-'.Str::upper(Str::random(10));
            WalletTransaction::query()->create([
                'user_id' => $user->id,
                'role' => $role,
                'type' => 'top_up',
                'amount_etb' => $amountEtb,
                'reference' => $ref,
                'note' => "Converted {$points} reward points to {$role} wallet (+ETB {$amountEtb})",
                'created_at' => now(),
            ]);

            LoyaltyRedemption::query()->create([
                'user_id' => $user->id,
                'role' => $role,
                'reward_code' => 'wallet_transfer',
                'points_spent' => $points,
                'status' => 'completed',
                'metadata' => ['amount_etb' => $amountEtb, 'reference' => $ref],
            ]);

            $this->recordTransaction(
                $user,
                $role,
                'redemption',
                $ref,
                -$points,
                "Converted {$points} points to {$role} wallet (+ETB {$amountEtb})",
            );

            return [
                'ok' => true,
                'converted_points' => $points,
                'credited_etb' => $amountEtb,
                'loyalty' => $this->summary($user, $role),
            ];
        });
    }

    public function applyReferralCode(User $user, string $code): array
    {
        if ($user->referred_by_user_id) {
            throw new ToloApiException('Referral code already applied', 422);
        }

        $referrer = User::query()
            ->where('referral_code', strtoupper(trim($code)))
            ->where('id', '!=', $user->id)
            ->first();

        if (! $referrer) {
            throw new ToloApiException('Invalid referral code', 422);
        }

        $user->update(['referred_by_user_id' => $referrer->id]);

        LoyaltyReferral::query()->firstOrCreate(
            ['referred_user_id' => $user->id],
            [
                'referrer_user_id' => $referrer->id,
                'status' => 'completed',
                'completed_at' => now(),
            ],
        );

        $refRole = $referrer->isProvider() ? 'provider' : 'customer';
        $pts = (int) config("tolo_loyalty.{$refRole}.earn.referral_invite", 1);
        if ($pts > 0) {
            $this->award(
                $referrer,
                $refRole,
                'referral_invite',
                'ref_user_'.$user->id,
                $pts,
                'Referral bonus: invited '.$user->displayName().' (+'.$pts.' pt)',
            );
        }

        return [
            'ok' => true,
            'message' => 'Referral code applied successfully!',
        ];
    }

    public function onOrderCompleted(ServiceOrder $order): void
    {
        $customer = User::query()->find($order->user_id);
        if ($customer) {
            $pts = (int) config('tolo_loyalty.customer.earn.order_completed', 1);
            if ($pts > 0) {
                $this->award(
                    $customer,
                    'customer',
                    'order_completed',
                    'order_complete_'.$order->id,
                    $pts,
                    'Completed order #'.$order->id.' (+'.$pts.' pt)',
                );
            }
        }

        if ($order->provider_user_id) {
            $provider = User::query()->find($order->provider_user_id);
            if ($provider) {
                $pts = (int) config('tolo_loyalty.provider.earn.job_completed', 1);
                if ($pts > 0) {
                    $this->award(
                        $provider,
                        'provider',
                        'job_completed',
                        'job_complete_'.$order->id,
                        $pts,
                        'Completed job #'.$order->id.' (+'.$pts.' pt)',
                    );
                }
            }
        }
    }

    public function onOrderCancelled(ServiceOrder $order, ?User $cancelledBy = null): void
    {
        $targetUser = $cancelledBy;
        if (! $targetUser) {
            $targetUser = User::query()->find($order->user_id);
        }

        if (! $targetUser) {
            return;
        }

        $role = $targetUser->isProvider() ? 'provider' : 'customer';
        $deduction = (int) config("tolo_loyalty.{$role}.earn.order_cancelled", -1);
        if ($deduction >= 0) {
            $deduction = -1;
        }

        $this->award(
            $targetUser,
            $role,
            'order_cancelled',
            'cancel_'.$order->id.'_'.$targetUser->id,
            $deduction,
            'Cancellation deduction for order #'.$order->id.' ('.$deduction.' pt)',
        );
    }

    public function onReviewSubmitted(
        User $customer,
        ServiceOrder $order,
        int $rating,
        bool $hasPhotos,
    ): void {
        $pts = (int) config('tolo_loyalty.customer.earn.review_submitted', 0);
        if ($pts > 0) {
            $this->award(
                $customer,
                'customer',
                'review_submitted',
                $order->id,
                $pts,
                'Submitted review for '.$order->service_name,
            );
        }
    }

    public function onSubscriptionPurchased(User $provider): void
    {
        $pts = (int) config('tolo_loyalty.provider.earn.subscription_renewal', 0);
        if ($pts <= 0) {
            return;
        }

        $subs = ProviderSubscription::query()
            ->where('user_id', $provider->id)
            ->orderByDesc('created_at')
            ->limit(2)
            ->get();

        if ($subs->count() < 2) {
            return;
        }

        $previous = $subs->get(1);
        if ($previous->ends_at && $previous->ends_at->greaterThan(now()->subDays(7))) {
            $this->award(
                $provider,
                'provider',
                'subscription_renewal',
                'sub_'.$subs->first()->id,
                $pts,
                'Renewed subscription before expiry',
            );
        }
    }

    protected function award(
        User $user,
        string $role,
        string $action,
        ?string $referenceId,
        int $points,
        ?string $description = null,
    ): bool {
        if ($points === 0) {
            return false;
        }

        try {
            DB::transaction(function () use ($user, $role, $action, $referenceId, $points, $description) {
                $this->recordTransaction($user, $role, $action, $referenceId, $points, $description);

                $account = $this->account($user, $role);
                if ($points > 0) {
                    $account->increment('points_balance', $points);
                    $account->increment('lifetime_points', $points);
                } else {
                    $newBalance = max(0, (int) $account->points_balance + $points);
                    $account->update(['points_balance' => $newBalance]);
                }
            });

            return true;
        } catch (QueryException $e) {
            if (str_contains($e->getMessage(), 'loyalty_tx_unique') || str_contains($e->getMessage(), 'Duplicate entry')) {
                return false;
            }
            throw $e;
        }
    }

    protected function recordTransaction(
        User $user,
        string $role,
        string $action,
        ?string $referenceId,
        int $points,
        ?string $description,
    ): void {
        LoyaltyTransaction::query()->create([
            'user_id' => $user->id,
            'role' => $role,
            'action_type' => $action,
            'reference_id' => $referenceId,
            'points' => $points,
            'description' => $description,
            'created_at' => now(),
        ]);
    }

    protected function account(User $user, string $role): LoyaltyAccount
    {
        return LoyaltyAccount::query()->firstOrCreate(
            ['user_id' => $user->id, 'role' => $role],
            ['points_balance' => 0, 'lifetime_points' => 0],
        );
    }

    protected function referralCode(User $user): string
    {
        if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'referral_code')) {
            if ($user->referral_code) {
                return $user->referral_code;
            }

            $code = 'T'.strtoupper(Str::random(6));
            try {
                while (User::query()->where('referral_code', $code)->exists()) {
                    $code = 'T'.strtoupper(Str::random(6));
                }
                $user->update(['referral_code' => $code]);
                return $code;
            } catch (\Throwable $e) {}
        }

        return 'TOLOFINDS';
    }

    protected function checkCustomerMilestones(User $customer): void
    {
        $completed = ServiceOrder::query()
            ->where('user_id', $customer->id)
            ->where('status', 'completed')
            ->count();

        if ($completed >= 5) {
            $this->award(
                $customer,
                'customer',
                'milestone_5_orders',
                'milestone_5',
                (int) config('tolo_loyalty.customer.earn.milestone_5_orders', 20),
                'Bonus: 5 completed orders',
            );
        }

        if ($completed >= 10) {
            $this->award(
                $customer,
                'customer',
                'milestone_10_orders',
                'milestone_10',
                (int) config('tolo_loyalty.customer.earn.milestone_10_orders', 50),
                'Bonus: 10 completed orders',
            );
        }
    }

    public function checkReferralGroupAward(User $referrer): void
    {
        $role = $referrer->isProvider() ? 'provider' : 'customer';

        $groupCount = (int) config("tolo_loyalty.{$role}.earn.referral_group_count", 5);
        $groupReward = (int) config("tolo_loyalty.{$role}.earn.referral_group_reward", 2);

        if ($groupCount <= 0 || $groupReward <= 0) {
            return;
        }

        $totalInvites = (int) LoyaltyReferral::query()
            ->where('referrer_user_id', $referrer->id)
            ->count();

        $completedGroups = intdiv($totalInvites, $groupCount);

        for ($g = 1; $g <= $completedGroups; $g++) {
            $refId = 'invite_group_'.$groupCount.'_'.$g;
            $alreadyAwarded = LoyaltyTransaction::query()
                ->where('user_id', $referrer->id)
                ->where('role', $role)
                ->where('action_type', 'referral_group_reward')
                ->where('reference_id', $refId)
                ->exists();

            if (! $alreadyAwarded) {
                $this->award(
                    $referrer,
                    $role,
                    'referral_group_reward',
                    $refId,
                    $groupReward,
                    "Referral bonus: invited {$groupCount} persons (+{$groupReward} ETB)",
                );
            }
        }
    }

    public function checkCustomerReferralGroupAward(User $referrer): void
    {
        $this->checkReferralGroupAward($referrer);
    }

    protected function completeReferralIfNeeded(User $user, string $orderId): void
    {
        $referral = LoyaltyReferral::query()
            ->where('referred_user_id', $user->id)
            ->where('status', 'pending')
            ->first();

        if (! $referral) {
            return;
        }

        $referral->update([
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        $referrer = User::query()->find($referral->referrer_user_id);
        if ($referrer) {
            $this->checkReferralGroupAward($referrer);
        }
    }

    protected function checkNoCancellationWeeklyBonus(User $user, string $role): void
    {
        $pts = (int) config("tolo_loyalty.{$role}.earn.no_cancellation_1_week", 0);
        if ($pts <= 0) {
            return;
        }

        $since = now()->subDays(7);
        $query = ServiceOrder::query();

        if ($role === 'customer') {
            $query->where('user_id', $user->id);
        } else {
            $query->where('provider_user_id', $user->id);
        }

        // 1. Check if there was any cancellation in the last 7 days
        $hasCancellations = (clone $query)
            ->where('status', 'cancelled')
            ->where('updated_at', '>=', $since)
            ->exists();

        if ($hasCancellations) {
            // If user has any cancellation in last 7 days -> 0 points awarded!
            return;
        }

        // 2. Check if user completed active orders/jobs in the last 7 days
        $hasCompletedActivity = (clone $query)
            ->where('status', 'completed')
            ->where('updated_at', '>=', $since)
            ->exists();

        if ($hasCompletedActivity) {
            $weekKey = 'no_cancel_'.now()->format('o-W');
            $pts = (int) config("tolo_loyalty.{$role}.earn.no_cancellation_1_week", 2);

            $this->award(
                $user,
                $role,
                'no_cancellation_1_week',
                $weekKey,
                $pts,
                'Weekly bonus: 7 days with 0 cancellations (+2 pts)',
            );
        }
    }

    protected function checkProviderBonuses(User $provider): void
    {
        $weekKey = now()->format('o-W');
        $weekCount = ServiceOrder::query()
            ->where('provider_user_id', $provider->id)
            ->where('status', 'completed')
            ->whereBetween('updated_at', [now()->startOfWeek(), now()->endOfWeek()])
            ->count();

        if ($weekCount >= 20) {
            $this->award(
                $provider,
                'provider',
                'weekly_bonus_20_jobs',
                $weekKey,
                (int) config('tolo_loyalty.provider.earn.weekly_bonus_20_jobs', 20),
                'Weekly bonus: 20+ completed jobs',
            );
        }

        $monthKey = now()->format('Y-m');
        $monthCount = ServiceOrder::query()
            ->where('provider_user_id', $provider->id)
            ->where('status', 'completed')
            ->whereBetween('updated_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->count();

        if ($monthCount >= 100) {
            $this->award(
                $provider,
                'provider',
                'monthly_bonus_100_jobs',
                $monthKey,
                (int) config('tolo_loyalty.provider.earn.monthly_bonus_100_jobs', 100),
                'Monthly bonus: 100+ completed jobs',
            );
        }

        $monthCancelKey = now()->format('Y-m').'_no_cancel';
        $cancelled = ServiceOrder::query()
            ->where('provider_user_id', $provider->id)
            ->where('status', 'cancelled')
            ->where('updated_at', '>=', now()->subDays(30))
            ->exists();

        if (! $cancelled) {
            $this->award(
                $provider,
                'provider',
                'no_cancel_30_days',
                $monthCancelKey,
                (int) config('tolo_loyalty.provider.earn.no_cancel_30_days', 30),
                'Bonus: no cancellations for 30 days',
            );
        }
    }

    protected function levelFor(string $role, int $lifetimePoints): array
    {
        $levels = config("tolo_loyalty.{$role}.levels", []);

        foreach (array_reverse($levels) as $level) {
            if ($lifetimePoints >= $level['min']) {
                return [
                    'id' => $level['id'],
                    'label' => $level['label'],
                    'min' => $level['min'],
                    'max' => $level['max'],
                ];
            }
        }

        return ['id' => 'bronze', 'label' => 'Bronze', 'min' => 0, 'max' => null];
    }

    protected function nextLevel(string $role, int $lifetimePoints): ?array
    {
        $levels = config("tolo_loyalty.{$role}.levels", []);

        foreach ($levels as $level) {
            if ($lifetimePoints < $level['min']) {
                return [
                    'id' => $level['id'],
                    'label' => $level['label'],
                    'points_needed' => $level['min'] - $lifetimePoints,
                ];
            }
        }

        return null;
    }

    protected function rewardCatalog(string $role): array
    {
        $rewards = config("tolo_loyalty.{$role}.rewards", []);

        return collect($rewards)->map(fn ($r, $code) => [
            'code' => $code,
            'label' => $r['label'],
            'points' => $r['points'],
            'discount_etb' => $r['discount_etb'] ?? null,
            'days' => $r['days'] ?? null,
            'discount_pct' => $r['discount_pct'] ?? null,
            'featured_days' => $r['featured_days'] ?? null,
        ])->values()->all();
    }

    protected function applyReward(User $user, string $role, string $code, array $reward): array
    {
        if ($role === 'customer') {
            $amount = (float) ($reward['discount_etb'] ?? 0);
            $wallet = CustomerWallet::query()->firstOrCreate(
                ['user_id' => $user->id],
                ['balance_etb' => 500],
            );
            $wallet->increment('balance_etb', $amount);

            $ref = 'LOY-'.strtoupper(Str::random(8));
            WalletTransaction::query()->create([
                'user_id' => $user->id,
                'type' => 'top_up',
                'amount_etb' => $amount,
                'reference' => $ref,
                'note' => 'Loyalty reward: '.$reward['label'],
                'created_at' => now(),
            ]);

            return [
                'type' => 'wallet_credit',
                'discount_etb' => $amount,
                'reference' => $ref,
            ];
        }

        $account = $this->account($user, 'provider');
        $metadata = ['type' => 'provider_benefit'];

        if (! empty($reward['days'])) {
            $active = ProviderSubscription::query()
                ->where('user_id', $user->id)
                ->where('status', 'active')
                ->where('ends_at', '>', now())
                ->orderByDesc('ends_at')
                ->first();

            if ($active) {
                $active->update([
                    'ends_at' => Carbon::parse($active->ends_at)->addDays((int) $reward['days']),
                ]);
                $metadata['subscription_extended_days'] = (int) $reward['days'];
            } else {
                ProviderSubscription::query()->create([
                    'user_id' => $user->id,
                    'plan' => 'loyalty_reward',
                    'status' => 'active',
                    'amount_etb' => 0,
                    'starts_at' => now(),
                    'ends_at' => now()->addDays((int) $reward['days']),
                ]);
                $metadata['subscription_granted_days'] = (int) $reward['days'];
            }
        }

        if (! empty($reward['discount_pct'])) {
            $account->update([
                'subscription_discount_pct' => (int) $reward['discount_pct'],
            ]);
            $metadata['subscription_discount_pct'] = (int) $reward['discount_pct'];
        }

        if (! empty($reward['featured_days'])) {
            $account->update([
                'is_featured' => true,
                'featured_until' => now()->addDays((int) $reward['featured_days']),
            ]);
            $metadata['featured_days'] = (int) $reward['featured_days'];
        }

        return $metadata;
    }
}
