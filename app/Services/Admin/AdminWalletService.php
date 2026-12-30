<?php

namespace App\Services\Admin;

use App\Models\ProviderWallet;
use App\Models\User;
use App\Models\WalletTopUpRequest;
use App\Models\WalletTransaction;
use App\Services\Notifications\AppNotificationService;
use App\Services\Support\ToloSchemaRepair;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminWalletService
{
    public function __construct(
        protected AppNotificationService $notifications,
        protected ToloSchemaRepair $schemaRepair,
    ) {}

    /* ════════════════════════════════════════════════
     |  PENDING WITHDRAWALS
     * ════════════════════════════════════════════════ */

    public function pendingWithdrawals(): Collection
    {
        return ProviderWallet::query()
            ->with(['user:id,full_name,phone,email'])
            ->where('pending_withdrawal_etb', '>', 0)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function markWithdrawalPaid(User $user): void
    {
        $wallet = ProviderWallet::query()->where('user_id', $user->id)->first();
        if (! $wallet || (float) $wallet->pending_withdrawal_etb <= 0) {
            return;
        }

        $wallet->update(['pending_withdrawal_etb' => 0]);
    }

    /* ════════════════════════════════════════════════
     |  TOP-UPS
     * ════════════════════════════════════════════════ */

    public function pendingTopUps(): Collection
    {
        $this->schemaRepair->ensureWalletTopUpRequestsTable();

        if (! Schema::hasTable('wallet_top_up_requests')) {
            return new Collection();
        }

        return WalletTopUpRequest::query()
            ->with(['user:id,full_name,phone,email'])
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->get();
    }

    public function recentTopUps(int $limit = 30): Collection
    {
        $this->schemaRepair->ensureWalletTopUpRequestsTable();

        if (! Schema::hasTable('wallet_top_up_requests')) {
            return new Collection();
        }

        return WalletTopUpRequest::query()
            ->with(['user:id,full_name,phone,email', 'reviewer'])
            ->whereIn('status', ['approved', 'rejected'])
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get();
    }

    public function approveTopUp(WalletTopUpRequest $request, mixed $admin = null): bool
    {
        if ($request->status !== 'pending') {
            return false;
        }

        DB::transaction(function () use ($request, $admin) {
            $wallet = ProviderWallet::query()->firstOrCreate(
                ['user_id' => $request->user_id],
                [
                    'balance_etb' => 0,
                    'pending_withdrawal_etb' => 0,
                ]
            );

            $wallet->increment('balance_etb', (float) $request->amount_etb);

            $ref = $request->transaction_reference ?: ('TOPUP-' . $request->id);
            $methodLabel = $request->methodLabel();

            WalletTransaction::query()->create([
                'user_id'    => $request->user_id,
                'role'       => $request->role ?: 'provider',
                'type'       => 'top_up',
                'amount_etb' => (float) $request->amount_etb,
                'reference'  => $ref,
                'note'       => "Wallet top-up via {$methodLabel} (Approved by admin)",
            ]);

            $request->update([
                'status'      => 'approved',
                'approved_by' => $admin?->id,
                'approved_at' => now(),
            ]);
        });

        try {
            $this->notifications->create(
                (int) $request->user_id,
                'wallet_top_up_approved',
                'Wallet Top-Up Approved!',
                'Your deposit of ETB ' . number_format((float) $request->amount_etb, 2) . ' via ' . $request->methodLabel() . ' has been approved and credited to your wallet.',
                [
                    'top_up_id'      => $request->id,
                    'amount_etb'     => (float) $request->amount_etb,
                    'payment_method' => $request->payment_method,
                ]
            );
        } catch (\Throwable) {}

        return true;
    }

    public function rejectTopUp(WalletTopUpRequest $request, ?string $reason = null, mixed $admin = null): bool
    {
        if ($request->status !== 'pending') {
            return false;
        }

        $request->update([
            'status'      => 'rejected',
            'admin_notes' => $reason,
            'approved_by' => $admin?->id,
            'approved_at' => now(),
        ]);

        try {
            $noteSuffix = $reason ? ' Reason: ' . $reason : '';
            $this->notifications->create(
                (int) $request->user_id,
                'wallet_top_up_rejected',
                'Wallet Top-Up Not Approved',
                'Your deposit of ETB ' . number_format((float) $request->amount_etb, 2) . ' was rejected.' . $noteSuffix,
                [
                    'top_up_id'  => $request->id,
                    'amount_etb' => (float) $request->amount_etb,
                    'reason'     => $reason,
                ]
            );
        } catch (\Throwable) {}

        return true;
    }
}