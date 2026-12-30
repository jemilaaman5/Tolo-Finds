<?php

namespace App\Services\Order;

use App\Exceptions\ToloApiException;
use App\Models\CustomerWallet;
use App\Models\OrderStatusLog;
use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\Provider\ProviderWalletService;
use App\Services\Push\PushNotificationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CustomerWalletService
{
    public function __construct(
        protected PushNotificationService $push,
        protected ProviderWalletService $providerWallet,
    ) {}

    public function summary(User $user): array
    {
        $wallet = $this->wallet($user);

        return [
            'balance_etb' => (float) $wallet->balance_etb,
        ];
    }

    public function transactions(User $user, int $limit = 30): array
    {
        $items = WalletTransaction::query()
            ->where('user_id', $user->id)
            ->where(fn ($q) => $q->where('role', 'customer')->orWhereNull('role'))
            ->whereIn('type', ['top_up', 'order_payment', 'refund', 'withdrawal'])
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (WalletTransaction $t) => [
                'id' => $t->id,
                'type' => $t->type,
                'amount_etb' => abs((float) $t->amount_etb),
                'reference' => $t->reference,
                'note' => $t->note,
                'created_at' => $t->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return ['transactions' => $items];
    }

    public function withdraw(User $user, float $amount, ?string $note = null): array
    {
        if ($amount < 100) {
            throw new ToloApiException('Minimum withdrawal is ETB 100', 422);
        }

        $wallet = $this->wallet($user);
        if ((float) $wallet->balance_etb < $amount) {
            throw new ToloApiException('Insufficient wallet balance', 422);
        }

        $wallet->decrement('balance_etb', $amount);

        WalletTransaction::query()->create([
            'user_id' => $user->id,
            'role' => 'customer',
            'type' => 'withdrawal',
            'amount_etb' => -$amount,
            'reference' => 'WD-'.Str::upper(Str::random(10)),
            'note' => $note ?? 'Customer withdrawal request',
            'created_at' => now(),
        ]);

        return [
            'ok' => true,
            'wallet' => $this->summary($user),
        ];
    }

    public function topUp(User $user, float $amount): array
    {
        throw new ToloApiException(
            'Manual top-up is disabled for customer accounts. Customer wallet receives funds by converting rewards or loyalty points.',
            422
        );
    }

    public function transferRewards(User $user, int $points): array
    {
        if ($points < 10) {
            throw new ToloApiException('Minimum transfer is 10 reward points', 422);
        }

        return DB::transaction(function () use ($user, $points) {
            $account = \App\Models\LoyaltyAccount::query()
                ->where('user_id', $user->id)
                ->where('role', 'customer')
                ->lockForUpdate()
                ->first();

            if (! $account || $account->points_balance < $points) {
                throw new ToloApiException('Insufficient reward points balance', 422);
            }

            $rate = (float) config('tolo_loyalty.customer.points_to_etb_rate', 1.0);
            $amountEtb = round($points * $rate, 2);

            if ($amountEtb <= 0) {
                throw new ToloApiException('Points value is too low to convert', 422);
            }

            $account->decrement('points_balance', $points);

            $wallet = $this->wallet($user);
            $wallet->increment('balance_etb', $amountEtb);

            $ref = 'REW-'.Str::upper(Str::random(10));
            WalletTransaction::query()->create([
                'user_id' => $user->id,
                'role' => 'customer',
                'type' => 'top_up',
                'amount_etb' => $amountEtb,
                'reference' => $ref,
                'note' => "Transferred {$points} reward points (+ETB {$amountEtb})",
                'created_at' => now(),
            ]);

            return [
                'ok' => true,
                'transferred_points' => $points,
                'credited_etb' => $amountEtb,
                'wallet' => $this->summary($user),
            ];
        });
    }

    public function payForOrder(User $user, string $orderId): array
    {
        return DB::transaction(function () use ($user, $orderId) {
            $order = ServiceOrder::query()
                ->where('user_id', $user->id)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (! $order) {
                throw new ToloApiException('Order not found', 404);
            }

            if ($order->top_up_paid) {
                throw new ToloApiException('Order already paid', 422);
            }

            if ($order->status === 'cancelled') {
                throw new ToloApiException('Order is cancelled', 422);
            }

            if ($order->status !== 'completed') {
                throw new ToloApiException(
                    'Payment is available after your provider marks the service as completed',
                    422
                );
            }

            $wallet = CustomerWallet::query()
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (! $wallet) {
                $wallet = CustomerWallet::query()->create([
                    'user_id' => $user->id,
                    'balance_etb' => 0,
                ]);
            }

            $price = (float) $order->price_etb;
            if ($wallet->balance_etb < $price) {
                throw new ToloApiException('Insufficient wallet balance', 422);
            }

            $wallet->decrement('balance_etb', $price);

            WalletTransaction::query()->create([
                'user_id' => $user->id,
                'role' => 'customer',
                'type' => 'order_payment',
                'amount_etb' => -$price,
                'reference' => $order->id,
                'note' => "Payment for {$order->service_name}",
                'created_at' => now(),
            ]);

            $order->update([
                'top_up_paid' => true,
            ]);

            OrderStatusLog::query()->create([
                'order_id' => $order->id,
                'status' => $order->status,
                'note' => 'Customer paid after service completion',
                'created_at' => now(),
            ]);

            $fresh = $order->fresh();

            if ($fresh->provider_user_id) {
                $provider = User::query()->find($fresh->provider_user_id);
                if ($provider) {
                    ProviderProfile::query()
                        ->where('user_id', $provider->id)
                        ->increment('jobs_completed');
                    $this->providerWallet->debitCommission($provider, $fresh);
                    $commission = $this->providerWallet->commissionForOrder($fresh);
                    $this->push->sendToUser(
                        (int) $provider->id,
                        'Payment received',
                        "Customer paid ETB {$price} for {$fresh->service_name}. ETB {$commission} commission deducted from your wallet.",
                        ['type' => 'order_paid', 'order_id' => $fresh->id],
                        'provider',
                    );
                }
            }

            app(\App\Services\Notifications\AppNotificationService::class)->create(
                $user->id,
                'order_paid',
                'Payment successful',
                "ETB {$price} paid for {$order->service_name}",
                ['order_id' => $order->id],
            );

            return [
                'ok' => true,
                'order' => $fresh->toApiPayload(),
                'wallet' => $this->summary($user),
            ];
        });
    }

    protected function wallet(User $user): CustomerWallet
    {
        return CustomerWallet::query()->firstOrCreate(
            ['user_id' => $user->id],
            ['balance_etb' => 0],
        );
    }
}
