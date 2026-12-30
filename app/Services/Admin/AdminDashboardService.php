<?php

namespace App\Services\Admin;

use App\Models\Complaint;
use App\Models\CustomerWallet;
use App\Models\EmergencyIncident;
use App\Models\OrderRating;
use App\Models\ProviderDocument;
use App\Models\ProviderProfile;
use App\Models\ProviderWallet;
use App\Models\ServiceOrder;
use App\Models\SubscriptionPayment;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\Provider\ProviderWalletService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminDashboardService
{
    public function __construct(protected ProviderWalletService $providerWallet) {}

    /* ─────────── Commission rate ─────────── */

    public function commissionRate(): float
    {
        return $this->providerWallet->platformCommissionRate();
    }

    public function commissionRatePercent(): float
    {
        return round($this->commissionRate() * 100, 1);
    }

    /* ─────────── Period resolver ─────────── */

    public function resolvePeriod(string $period, ?string $from = null, ?string $to = null): array
    {
        $now = now();

        return match ($period) {
            'today' => [$now->copy()->startOfDay(), $now->copy()->endOfDay()],
            'week'  => [$now->copy()->startOfWeek(), $now->copy()->endOfDay()],
            'year'  => [$now->copy()->startOfYear(), $now->copy()->endOfDay()],
            'custom' => [
                $from ? Carbon::parse($from)->startOfDay() : $now->copy()->startOfMonth(),
                $to ? Carbon::parse($to)->endOfDay() : $now->copy()->endOfDay(),
            ],
            default => [$now->copy()->startOfMonth(), $now->copy()->endOfDay()],
        };
    }

    /* ════════════════════════════════════════════════
     |  COMMISSION / KPI STATS
     * ════════════════════════════════════════════════ */

    public function commissionStats(string $period = 'month', ?string $from = null, ?string $to = null): array
    {
        [$start, $end] = $this->resolvePeriod($period, $from, $to);
        $rate = $this->commissionRate();

        $paidCompletedQuery = ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$start, $end]);

        $completedPaidCount = (clone $paidCompletedQuery)->count();
        $totalJobValue      = (float) (clone $paidCompletedQuery)->sum('price_etb');

        $toloCommission = $this->sumCommissionCollected($start, $end);
        if ($toloCommission <= 0 && $totalJobValue > 0) {
            $toloCommission = round($totalJobValue * $rate, 2);
        }

        $providerEarnings = round(max(0, $totalJobValue - $toloCommission), 2);

        $pendingCompleted = ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', false);

        $pendingCommission    = round((float) (clone $pendingCompleted)->sum('price_etb') * $rate, 2);
        $pendingPaymentsCount = (clone $pendingCompleted)->count();

        $paidOutProviders = $this->sumProviderPayouts($start, $end);

        $allTimeCommission = $this->sumCommissionCollected(null, null);
        $allTimeJobValue   = (float) ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->sum('price_etb');
        if ($allTimeCommission <= 0 && $allTimeJobValue > 0) {
            $allTimeCommission = round($allTimeJobValue * $rate, 2);
        }

        return [
            'period'                  => $period,
            'period_label'            => $this->periodLabel($period, $start, $end),
            'from'                    => $start->toDateString(),
            'to'                      => $end->toDateString(),
            'tolo_revenue'            => $toloCommission,
            'completed_jobs'          => $completedPaidCount,
            'total_job_value'         => $totalJobValue,
            'tolo_commission'         => $toloCommission,
            'pending_commission'      => $pendingCommission,
            'pending_payments_count'  => $pendingPaymentsCount,
            'paid_out_providers'      => $paidOutProviders,
            'provider_earnings'       => $providerEarnings,
            'commission_rate'         => $this->commissionRatePercent(),
            'all_time_revenue'        => $allTimeCommission,
            'all_time_job_value'      => $allTimeJobValue,
            'orders_active'           => ServiceOrder::queryActive()
                ->whereNotIn('status', ['completed', 'cancelled', 'no_response'])
                ->count(),
            'orders_cancelled'        => ServiceOrder::queryActive()->where('status', 'cancelled')->count(),
            'pending_withdrawals'     => ProviderWallet::query()->where('pending_withdrawal_etb', '>', 0)->count(),
            'pending_withdrawals_etb' => (float) ProviderWallet::query()->sum('pending_withdrawal_etb'),
            'open_complaints'         => Schema::hasTable('complaints')
                ? Complaint::query()->whereIn('status', ['open', 'investigating'])->count()
                : 0,
            'open_tickets'            => Schema::hasTable('support_tickets')
                ? SupportTicket::query()->whereIn('status', ['open', 'pending'])->count()
                : 0,
            'open_emergencies'        => Schema::hasTable('emergency_incidents')
                ? EmergencyIncident::query()->where('status', 'open')->count()
                : 0,
        ];
    }

    /* ════════════════════════════════════════════════
     |  REVENUE BREAKDOWN
     * ════════════════════════════════════════════════ */

    public function revenueBreakdown(): array
    {
        $rate = $this->commissionRate();

        $completedPaid = ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', true);

        $totalJobValue = (float) (clone $completedPaid)->sum('price_etb');
        $toloCommission = $this->sumCommissionCollected(null, null);
        if ($toloCommission <= 0 && $totalJobValue > 0) {
            $toloCommission = round($totalJobValue * $rate, 2);
        }

        $providerEarnings = round(max(0, $totalJobValue - $toloCommission), 2);

        $refunds = Schema::hasTable('wallet_transactions')
            ? (float) WalletTransaction::query()->where('type', 'refund')->sum(DB::raw('ABS(amount_etb)'))
            : 0.0;

        $cancelledJobs = ServiceOrder::queryActive()->where('status', 'cancelled')->count();

        $pendingPayments = ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', false)
            ->count();

        $pendingCommission = round(
            (float) ServiceOrder::queryActive()
                ->where('status', 'completed')
                ->where('top_up_paid', false)
                ->sum('price_etb') * $rate,
            2
        );

        $pendingPayouts = Schema::hasTable('provider_wallets')
            ? (float) ProviderWallet::query()->sum('pending_withdrawal_etb')
            : 0.0;

        $paidOut = $this->sumProviderPayouts(null, null);

        return [
            'completed_jobs'           => (clone $completedPaid)->count(),
            'total_job_value'          => $totalJobValue,
            'tolo_commission'          => $toloCommission,
            'provider_earnings'        => $providerEarnings,
            'refunds'                  => $refunds,
            'cancelled_jobs'           => $cancelledJobs,
            'pending_payments'         => $pendingPayments,
            'pending_commission'       => $pendingCommission,
            'pending_provider_payouts' => $pendingPayouts,
            'paid_out_providers'       => $paidOut,
            'net_tolo_revenue'         => round($toloCommission - $refunds, 2),
        ];
    }

    /* ════════════════════════════════════════════════
     |  REVENUE CHART
     * ════════════════════════════════════════════════ */

    public function revenueChart(string $period = 'month', ?string $from = null, ?string $to = null): array
    {
        [$start, $end] = $this->resolvePeriod($period, $from, $to);
        $rate = $this->commissionRate();
        $points = [];

        if ($period === 'today') {
            for ($h = 0; $h < 24; $h += 3) {
                $slotStart = $start->copy()->addHours($h);
                $slotEnd   = $slotStart->copy()->addHours(3)->subSecond();
                $value     = $this->commissionForRange($slotStart, min($slotEnd, $end), $rate);
                $points[]  = ['label' => $slotStart->format('H:i'), 'value' => $value];
            }
            return $points;
        }

        if ($period === 'week') {
            for ($i = 6; $i >= 0; $i--) {
                $day    = $end->copy()->subDays($i)->startOfDay();
                $dayEnd = $day->copy()->endOfDay();
                $value  = $this->commissionForRange(max($day, $start), min($dayEnd, $end), $rate);
                $points[] = ['label' => $day->format('D'), 'value' => $value];
            }
            return $points;
        }

        if ($period === 'year') {
            for ($i = 11; $i >= 0; $i--) {
                $month    = $end->copy()->startOfMonth()->subMonths($i);
                $monthEnd = $month->copy()->endOfMonth();
                $value    = $this->commissionForRange(max($month, $start), min($monthEnd, $end), $rate);
                $points[] = ['label' => $month->format('M'), 'value' => $value];
            }
            return $points;
        }

        if ($period === 'custom') {
            $days   = max(1, $start->diffInDays($end) + 1);
            $step   = max(1, (int) ceil($days / 12));
            $cursor = $start->copy();
            while ($cursor <= $end) {
                $slotEnd = $cursor->copy()->addDays($step - 1)->endOfDay();
                $value   = $this->commissionForRange($cursor, min($slotEnd, $end), $rate);
                $points[] = ['label' => $cursor->format('M j'), 'value' => $value];
                $cursor->addDays($step);
            }
            return $points;
        }

        for ($i = 5; $i >= 0; $i--) {
            $month    = $end->copy()->startOfMonth()->subMonths($i);
            $monthEnd = $month->copy()->endOfMonth();
            $value    = $this->commissionForRange(max($month, $start), min($monthEnd, $end), $rate);
            $points[] = ['label' => $month->format('M Y'), 'value' => $value];
        }

        return $points;
    }

    /* ════════════════════════════════════════════════
     |  COMPLETED JOBS / ORDERS
     * ════════════════════════════════════════════════ */

    public function completedJobs(int $limit = 15): array
    {
        $rate = $this->commissionRate();

        return ServiceOrder::queryActive()
            ->with(['user:id,full_name,phone', 'providerUser:id,full_name,phone'])
            ->where('status', 'completed')
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get()
            ->map(function (ServiceOrder $order) use ($rate) {
                $price      = (float) $order->price_etb;
                $commission = $this->commissionForOrder($order, $rate);
                $providerEarnings = round(max(0, $price - $commission), 2);

                return [
                    'order'             => $order,
                    'job_price'         => $price,
                    'commission'        => $commission,
                    'provider_earnings' => $providerEarnings,
                    'payment_status'    => $order->top_up_paid ? 'Paid' : 'Pending payment',
                ];
            })
            ->all();
    }

    public function recentOrders(int $limit = 8): array
    {
        return ServiceOrder::queryActive()
            ->with(['user:id,full_name,phone,email', 'providerUser:id,full_name,phone'])
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->all();
    }

    /* ════════════════════════════════════════════════
     |  AGGREGATED CHARTS
     * ════════════════════════════════════════════════ */

    public function stats(): array
    {
        return $this->commissionStats('month');
    }

    public function charts(): array
    {
        return [
            'revenue'         => $this->revenueChart('month'),
            'daily_bookings'  => $this->dailyBookingsChart(),
            'top_services'    => $this->topServicesChart(),
            'completion_rate' => $this->completionRate(),
        ];
    }

    /* ════════════════════════════════════════════════
     |  LIVE FEED
     * ════════════════════════════════════════════════ */

    public function liveFeed(int $limit = 20): array
    {
        $feed = [];

        foreach (ServiceOrder::queryActive()->orderByDesc('created_at')->limit(8)->get() as $o) {
            $feed[] = [
                'at'   => $o->created_at,
                'type' => 'booking',
                'text' => "Booking {$o->status}: {$o->service_name} ({$o->id})",
            ];
        }

        if (Schema::hasTable('wallet_transactions')) {
            foreach (WalletTransaction::query()->orderByDesc('created_at')->limit(8)->get() as $tx) {
                $feed[] = [
                    'at'   => $tx->created_at,
                    'type' => $tx->type === 'commission' ? 'commission' : 'payment',
                    'text' => ucfirst(str_replace('_', ' ', $tx->type)) . ': ETB ' . number_format(abs((float) $tx->amount_etb), 0),
                ];
            }
        }

        if (Schema::hasTable('order_ratings')) {
            foreach (OrderRating::query()->orderByDesc('created_at')->limit(4)->get() as $r) {
                $feed[] = [
                    'at'   => $r->created_at,
                    'type' => 'review',
                    'text' => "Review {$r->rating}★" . ($r->review ? ': ' . str($r->review)->limit(60) : ''),
                ];
            }
        }

        usort($feed, fn ($a, $b) => ($b['at']?->timestamp ?? 0) <=> ($a['at']?->timestamp ?? 0));

        return array_slice($feed, 0, $limit);
    }

    /* ════════════════════════════════════════════════
     |  WALLET SNAPSHOT
     * ════════════════════════════════════════════════ */

    public function walletSnapshot(): array
    {
        return [
            'customer_balances' => Schema::hasTable('customer_wallets')
                ? (float) CustomerWallet::query()->sum('balance_etb')
                : 0,
            'provider_balances' => Schema::hasTable('provider_wallets')
                ? (float) ProviderWallet::query()->sum('balance_etb')
                : 0,
            'pending_payouts'   => Schema::hasTable('provider_wallets')
                ? (float) ProviderWallet::query()->sum('pending_withdrawal_etb')
                : 0,
        ];
    }

    /* ════════════════════════════════════════════════
     |  PROTECTED HELPERS
     * ════════════════════════════════════════════════ */

    protected function commissionForOrder(ServiceOrder $order, ?float $rate = null): float
    {
        if (Schema::hasTable('wallet_transactions')) {
            $tx = WalletTransaction::query()
                ->where('type', 'commission')
                ->where('reference', $order->id)
                ->first();

            if ($tx) {
                return round(abs((float) $tx->amount_etb), 2);
            }
        }

        $rate ??= $this->commissionRate();

        return round((float) $order->price_etb * $rate, 2);
    }

    protected function commissionForRange(Carbon $start, Carbon $end, float $rate): float
    {
        $collected = $this->sumCommissionCollected($start, $end);
        if ($collected > 0) {
            return $collected;
        }

        $jobValue = (float) ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$start, $end])
            ->sum('price_etb');

        return round($jobValue * $rate, 2);
    }

    protected function sumCommissionCollected(?Carbon $start, ?Carbon $end): float
    {
        if (! Schema::hasTable('wallet_transactions')) {
            return 0.0;
        }

        $query = WalletTransaction::query()->where('type', 'commission');

        if ($start && $end) {
            $query->whereBetween('created_at', [$start, $end]);
        }

        return (float) $query->sum(DB::raw('ABS(amount_etb)'));
    }

    protected function sumProviderPayouts(?Carbon $start, ?Carbon $end): float
    {
        if (! Schema::hasTable('wallet_transactions')) {
            return 0.0;
        }

        $query = WalletTransaction::query()->where('type', 'withdrawal');

        if ($start && $end) {
            $query->whereBetween('created_at', [$start, $end]);
        }

        return (float) $query->sum(DB::raw('ABS(amount_etb)'));
    }

    protected function dailyBookingsChart(): array
    {
        $dailyBookings = [];
        for ($i = 13; $i >= 0; $i--) {
            $day = today()->subDays($i);
            $dailyBookings[] = [
                'label' => $day->format('M j'),
                'value' => ServiceOrder::queryActive()->whereDate('created_at', $day)->count(),
            ];
        }

        return $dailyBookings;
    }

    protected function topServicesChart(): array
    {
        return ServiceOrder::queryActive()
            ->select('service_name', DB::raw('COUNT(*) as total'))
            ->groupBy('service_name')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn ($r) => ['label' => $r->service_name ?: 'Unknown', 'value' => (int) $r->total])
            ->all();
    }

    protected function completionRate(): float
    {
        $completed  = ServiceOrder::queryActive()->where('status', 'completed')->count();
        $totalEnded = ServiceOrder::queryActive()
            ->whereIn('status', ['completed', 'cancelled'])
            ->count();

        return $totalEnded > 0 ? round(($completed / $totalEnded) * 100, 1) : 0;
    }

    protected function periodLabel(string $period, Carbon $start, Carbon $end): string
    {
        return match ($period) {
            'today'  => 'Today',
            'week'   => 'This week',
            'year'   => 'This year',
            'custom' => $start->format('M j, Y') . ' – ' . $end->format('M j, Y'),
            default  => 'This month',
        };
    }
}