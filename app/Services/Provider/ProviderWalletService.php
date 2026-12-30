<?php

namespace App\Services\Provider;

use App\Exceptions\ToloApiException;
use App\Models\ProviderWallet;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\WalletTopUpRequest;
use App\Models\WalletTransaction;
use App\Services\Support\ToloSchemaRepair;
use App\Support\MediaPaths;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ProviderWalletService
{
    public function platformCommissionRate(): float
    {
        $fromSetting = \App\Models\PlatformSetting::getValue('commission_rate', null);
        if ($fromSetting !== null && $fromSetting !== '') {
            return (float) $fromSetting / 100;
        }

        return (float) config('tolo.provider_platform_commission_rate', 0.10);
    }

    public function creditLimitEtb(): float
    {
        return (float) config('tolo.provider_wallet_credit_limit_etb', -100);
    }

    public function getDepositAccounts(): array
    {
        return array_values(config('tolo.manual_deposit_accounts', []));
    }

    public function summary(User $user): array
    {
        if (! Schema::hasTable('provider_wallets')) {
            return $this->emptySummary();
        }

        try {
            $wallet = $this->wallet($user);
            $balance = (float) $wallet->balance_etb;
            $creditLimit = $this->creditLimitEtb();

            $earningsQuery = ServiceOrder::query()
                ->where('status', 'completed');

            if (Schema::hasColumn('service_orders', 'provider_user_id')) {
                $earningsQuery->where('provider_user_id', $user->id);
            } else {
                $earningsQuery->whereRaw('1 = 0');
            }

            $earningsTotal = (clone $earningsQuery)->sum('price_etb');
            $earningsToday = (clone $earningsQuery)
                ->whereDate('updated_at', today())
                ->sum('price_etb');

            $pendingTopUpsQuery = Schema::hasTable('wallet_top_up_requests')
                ? WalletTopUpRequest::query()->where('user_id', $user->id)->where('status', 'pending')
                : null;
            $pendingTopUpAmount = $pendingTopUpsQuery ? (float) (clone $pendingTopUpsQuery)->sum('amount_etb') : 0.0;
            $pendingTopUpsCount = $pendingTopUpsQuery ? (int) $pendingTopUpsQuery->count() : 0;

            return [
                'balance_etb' => $balance,
                'pending_withdrawal_etb' => (float) $wallet->pending_withdrawal_etb,
                'pending_top_up_amount_etb' => $pendingTopUpAmount,
                'pending_top_ups_count' => $pendingTopUpsCount,
                'earnings_total_etb' => (float) $earningsTotal,
                'earnings_today_etb' => (float) $earningsToday,
                'commission_rate' => $this->platformCommissionRate(),
                'credit_limit_etb' => $creditLimit,
                'available_credit_etb' => round(max(0, $balance - $creditLimit), 2),
                'needs_top_up' => $balance <= 0,
                'deposit_accounts' => $this->getDepositAccounts(),
            ];
        } catch (\Throwable) {
            return $this->emptySummary();
        }
    }

    public function transactions(User $user, int $limit = 30): array
    {
        $items = WalletTransaction::query()
            ->where('user_id', $user->id)
            ->where('role', 'provider')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (WalletTransaction $t) => [
                'id' => $t->id,
                'type' => $t->type,
                'amount_etb' => (float) $t->amount_etb,
                'reference' => $t->reference,
                'note' => $t->note,
                'created_at' => $t->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return ['transactions' => $items];
    }

    public function debitCommission(User $user, ServiceOrder $order): void
    {
        $alreadyDebited = WalletTransaction::query()
            ->where('user_id', $user->id)
            ->where('role', 'provider')
            ->where('type', 'commission')
            ->where('reference', $order->id)
            ->exists();

        if ($alreadyDebited) {
            return;
        }

        $commission = $this->commissionForOrder($order);
        if ($commission <= 0) {
            return;
        }

        $this->applyCommissionDebit($user, $order, $commission);
    }

    public function commissionForOrder(ServiceOrder $order): float
    {
        return round((float) $order->price_etb * $this->platformCommissionRate(), 2);
    }

    public function minRequiredBalanceEtb(): float
    {
        return 300.0;
    }

    public function assertCanAcceptJob(User $user, ?float $orderPriceEtb = null): void
    {
        $wallet = $this->wallet($user);
        $balance = (float) $wallet->balance_etb;
        $minRequired = $this->minRequiredBalanceEtb();

        if ($balance < $minRequired) {
            throw new ToloApiException(
                'A minimum wallet balance of ETB 300 is required to accept job requests. Please top up your wallet to continue.',
                422
            );
        }

        if ($orderPriceEtb !== null && $orderPriceEtb > 0) {
            $commission = round($orderPriceEtb * $this->platformCommissionRate(), 2);
            if ($balance - $commission < 0) {
                throw new ToloApiException(
                    "Insufficient wallet balance for ETB {$commission} commission. Please top up your wallet to accept this job.",
                    422
                );
            }
        }
    }

    protected function applyCommissionDebit(User $user, ServiceOrder $order, float $commission): void
    {
        $wallet = $this->wallet($user);
        $balance = (float) $wallet->balance_etb;
        $creditLimit = $this->creditLimitEtb();

        if ($balance - $commission < $creditLimit) {
            throw new ToloApiException(
                'Wallet credit limit reached. Top up your wallet to receive payment for this job.',
                422
            );
        }

        $wallet->decrement('balance_etb', $commission);

        WalletTransaction::query()->create([
            'user_id' => $user->id,
            'role' => 'provider',
            'type' => 'commission',
            'amount_etb' => -$commission,
            'reference' => $order->id,
            'note' => "Platform commission ({$order->service_name})",
        ]);
    }

    public function topUp(
        User $user,
        float $amount,
        string $paymentMethod = 'telebirr',
        ?string $phone = null,
    ): array {
        if ($amount < 300) {
            throw new ToloApiException('Minimum deposit amount is ETB 300', 422);
        }

        $wallet = $this->wallet($user);
        $wallet->increment('balance_etb', $amount);

        $ref = 'TU-'.Str::upper(Str::random(10));
        $methodLabel = str_replace('_', ' ', $paymentMethod);
        $note = "Wallet top-up via {$methodLabel}";
        if ($phone) {
            $note .= " 路 {$phone}";
        }

        WalletTransaction::query()->create([
            'user_id' => $user->id,
            'role' => 'provider',
            'type' => 'top_up',
            'amount_etb' => $amount,
            'reference' => $ref,
            'note' => $note,
        ]);

        return [
            'ok' => true,
            'reference' => $ref,
            'wallet' => $this->summary($user),
        ];
    }

    public function submitManualTopUp(
        User $user,
        float $amount,
        string $paymentMethod,
        ?string $reference = null,
        ?string $senderPhone = null,
        ?string $senderName = null,
        ?UploadedFile $receipt = null,
    ): array {
        if ($amount < 300) {
            throw new ToloApiException('Minimum deposit amount is ETB 300', 422);
        }

        $validMethods = ['telebirr', 'mpesa', 'localbank'];
        $cleanMethod = strtolower(trim($paymentMethod));
        if (! in_array($cleanMethod, $validMethods, true)) {
            throw new ToloApiException('Invalid payment method. Choose telebirr, mpesa, or localbank.', 422);
        }

        app(ToloSchemaRepair::class)->ensureWalletTopUpRequestsTable();

        $receiptUrl = null;
        if ($receipt !== null && $receipt->isValid()) {
            $ext = $receipt->getClientOriginalExtension() ?: 'jpg';
            $filename = 'topup_'.$user->id.'_'.time().'_'.Str::random(8).'.'.$ext;
            $dir = MediaPaths::walletReceiptDir($user->id);
            MediaPaths::ensureDirectory($dir);
            $path = $receipt->storeAs($dir, $filename, 'public');
            $receiptUrl = '/storage/'.$path;
        }

        $topUpRequest = WalletTopUpRequest::query()->create([
            'user_id' => $user->id,
            'role' => 'provider',
            'amount_etb' => $amount,
            'payment_method' => $cleanMethod,
            'transaction_reference' => $reference,
            'sender_phone' => $senderPhone,
            'sender_name' => $senderName,
            'receipt_url' => $receiptUrl,
            'status' => 'pending',
        ]);

        return [
            'ok' => true,
            'message' => 'Deposit request submitted successfully! Your wallet balance will be updated once approved by admin.',
            'request' => [
                'id' => $topUpRequest->id,
                'amount_etb' => (float) $topUpRequest->amount_etb,
                'payment_method' => $topUpRequest->payment_method,
                'method_label' => $topUpRequest->methodLabel(),
                'transaction_reference' => $topUpRequest->transaction_reference,
                'sender_phone' => $topUpRequest->sender_phone,
                'sender_name' => $topUpRequest->sender_name,
                'receipt_url' => $topUpRequest->receipt_full_url,
                'status' => $topUpRequest->status,
                'created_at' => $topUpRequest->created_at?->toIso8601String(),
            ],
            'wallet' => $this->summary($user),
        ];
    }

    public function topUpRequests(User $user, int $limit = 20): array
    {
        app(ToloSchemaRepair::class)->ensureWalletTopUpRequestsTable();

        $items = WalletTopUpRequest::query()
            ->where('user_id', $user->id)
            ->where('role', 'provider')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (WalletTopUpRequest $r) => [
                'id' => $r->id,
                'amount_etb' => (float) $r->amount_etb,
                'payment_method' => $r->payment_method,
                'method_label' => $r->methodLabel(),
                'transaction_reference' => $r->transaction_reference,
                'sender_phone' => $r->sender_phone,
                'sender_name' => $r->sender_name,
                'receipt_url' => $r->receipt_full_url,
                'status' => $r->status,
                'admin_notes' => $r->admin_notes,
                'created_at' => $r->created_at?->toIso8601String(),
                'approved_at' => $r->approved_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return ['requests' => $items];
    }

    public function withdraw(User $user, float $amount, ?string $note = null): array
    {
        if ($amount < 100) {
            throw new ToloApiException('Minimum withdrawal is ETB 100', 422);
        }

        $wallet = $this->wallet($user);
        if ($wallet->balance_etb < $amount) {
            throw new ToloApiException('Insufficient wallet balance', 422);
        }

        $wallet->decrement('balance_etb', $amount);
        $wallet->increment('pending_withdrawal_etb', $amount);

        $ref = 'WD-'.Str::upper(Str::random(10));
        WalletTransaction::query()->create([
            'user_id' => $user->id,
            'role' => 'provider',
            'type' => 'withdrawal',
            'amount_etb' => -$amount,
            'reference' => $ref,
            'note' => $note ?? 'Withdrawal request',
        ]);

        return [
            'ok' => true,
            'reference' => $ref,
            'wallet' => $this->summary($user),
        ];
    }

    public function debitForSubscription(
        User $user,
        float $amount,
        string $reference,
        string $planLabel,
    ): void {
        if ($amount <= 0) {
            return;
        }

        $wallet = $this->wallet($user);
        if ((float) $wallet->balance_etb < $amount) {
            throw new ToloApiException(
                'Insufficient wallet balance. Top up your wallet or choose another payment method.',
                422
            );
        }

        $wallet->decrement('balance_etb', $amount);

        WalletTransaction::query()->create([
            'user_id' => $user->id,
            'role' => 'provider',
            'type' => 'subscription',
            'amount_etb' => -$amount,
            'reference' => $reference,
            'note' => "Subscription: {$planLabel}",
        ]);
    }

    protected function wallet(User $user): ProviderWallet
    {
        return ProviderWallet::query()->firstOrCreate(
            ['user_id' => $user->id],
            ['balance_etb' => 0, 'pending_withdrawal_etb' => 0],
        );
    }

    protected function emptySummary(): array
    {
        $creditLimit = $this->creditLimitEtb();

        return [
            'balance_etb' => 0.0,
            'pending_withdrawal_etb' => 0.0,
            'earnings_total_etb' => 0.0,
            'earnings_today_etb' => 0.0,
            'commission_rate' => $this->platformCommissionRate(),
            'credit_limit_etb' => $creditLimit,
            'available_credit_etb' => round(max(0, 0 - $creditLimit), 2),
            'needs_top_up' => true,
        ];
    }
}
