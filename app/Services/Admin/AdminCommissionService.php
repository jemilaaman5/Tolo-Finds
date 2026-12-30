<?php

namespace App\Services\Admin;

use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\WalletTransaction;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminCommissionService
{
    public function __construct(protected AdminDashboardService $dashboard) {}

    public function pageData(
        string $period = 'month',
        ?string $from = null,
        ?string $to = null,
        ?string $search = null,
    ): array {
        [$start, $end] = $this->dashboard->resolvePeriod($period, $from, $to);
        $stats = $this->dashboard->commissionStats($period, $from, $to);
        $prev = $this->previousPeriod($start, $end);
        $prevCommission = $this->dashboardCommissionTotal($prev[0], $prev[1]);

        $totalCommission = (float) $stats['tolo_commission'];
        $dealsClosed = (int) $stats['completed_jobs'];
        $avgCommission = $dealsClosed > 0 ? round($totalCommission / $dealsClosed, 2) : 0.0;
        $growth = $prevCommission > 0
            ? round((($totalCommission - $prevCommission) / $prevCommission) * 100, 1)
            : ($totalCommission > 0 ? 100.0 : 0.0);

        return [
            'period' => $period,
            'from' => $from,
            'to' => $to,
            'search' => $search,
            'stats' => $stats,
            'summary' => [
                'total_earnings' => $totalCommission,
                'deals_closed' => $dealsClosed,
                'average_commission' => $avgCommission,
                'growth_percent' => $growth,
                'growth_positive' => $growth >= 0,
            ],
            'top_providers' => $this->topProviders($start, $end, 5),
            'earnings_chart' => $this->dashboard->revenueChart($period, $from, $to),
            'monthly_chart' => $this->monthlyEarningsChart(6),
            'provider_targets' => $this->providerTargets($start, $end, 3),
            'breakdown' => $this->commissionBreakdown($start, $end, $search),
        ];
    }

    public function topProviders(Carbon $start, Carbon $end, int $limit = 5): array
    {
        $rate = $this->dashboard->commissionRate();

        $rows = ServiceOrder::queryActive()
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$start, $end])
            ->whereNotNull('provider_user_id')
            ->select(
                'provider_user_id',
                DB::raw('SUM(price_etb) as job_value'),
                DB::raw('COUNT(*) as jobs_count'),
            )
            ->groupBy('provider_user_id')
            ->orderByDesc('job_value')
            ->limit($limit)
            ->get();

        $providerIds = $rows->pluck('provider_user_id')->filter()->all();
        $users = User::query()->whereIn('id', $providerIds)->get()->keyBy('id');
        $profiles = ProviderProfile::query()->whereIn('user_id', $providerIds)->get()->keyBy('user_id');

        return $rows->map(function ($row) use ($users, $profiles, $rate, $start, $end) {
            $user = $users->get($row->provider_user_id);
            $profile = $profiles->get($row->provider_user_id);
            $jobValue = (float) $row->job_value;
            $commission = round($jobValue * $rate, 2);
            $trend = $this->providerTrend((int) $row->provider_user_id, $start, $end, $rate);

            return [
                'id' => (int) $row->provider_user_id,
                'name' => $user?->displayName() ?? 'Provider',
                'role' => $profile?->company_name ?: ($profile?->slug ?: 'Service Provider'),
                'earnings' => $commission,
                'jobs' => (int) $row->jobs_count,
                'trend' => $trend,
            ];
        })->values()->all();
    }

    public function providerTargets(Carbon $start, Carbon $end, int $limit = 3): array
    {
        $top = $this->topProviders($start, $end, $limit);
        $targets = [];

        foreach ($top as $provider) {
            $current = (float) $provider['earnings'];
            $goal = max(5000, round($current * 1.25, -2));
            if ($goal <= 0) {
                $goal = 5000;
            }
            $percent = min(100, round(($current / $goal) * 100));

            $targets[] = [
                'name' => $provider['name'],
                'current' => $current,
                'goal' => $goal,
                'percent' => $percent,
            ];
        }

        return $targets;
    }

    public function commissionBreakdown(
        Carbon $start,
        Carbon $end,
        ?string $search = null,
        int $perPage = 15,
    ): LengthAwarePaginator {
        $rate = $this->dashboard->commissionRate();
        $ratePercent = $this->dashboard->commissionRatePercent();

        $query = ServiceOrder::queryActive()
            ->with(['user:id,full_name,phone', 'providerUser:id,full_name,phone'])
            ->where('status', 'completed')
            ->whereBetween('updated_at', [$start, $end])
            ->orderByDesc('updated_at');

        if ($search = trim((string) $search)) {
            $query->where(function ($q) use ($search) {
                $q->where('id', 'like', "%{$search}%")
                    ->orWhere('service_name', 'like', "%{$search}%")
                    ->orWhere('provider_name', 'like', "%{$search}%");
            });
        }

        return $query->paginate($perPage)->through(function (ServiceOrder $order) use ($rate, $ratePercent) {
            $price = (float) $order->price_etb;
            $commission = $this->orderCommission($order, $rate);

            return [
                'order' => $order,
                'customer' => $order->user?->displayName() ?? 'Customer',
                'provider' => $order->providerUser?->displayName() ?? ($order->provider_name ?: '—'),
                'deal_name' => $order->service_name,
                'deal_size' => $price,
                'commission_rate' => $ratePercent,
                'commission_amount' => $commission,
                'payout_date' => $order->top_up_paid ? $order->updated_at?->format('M j, Y') : '—',
                'status' => $this->payoutStatus($order),
            ];
        });
    }

    protected function monthlyEarningsChart(int $months = 6): array
    {
        $points = [];
        for ($i = $months - 1; $i >= 0; $i--) {
            $month = now()->startOfMonth()->subMonths($i);
            $monthEnd = $month->copy()->endOfMonth();
            $value = $this->dashboardCommissionTotal($month, $monthEnd);
            $points[] = [
                'label' => $month->format('M Y'),
                'value' => $value,
            ];
        }

        return $points;
    }

    protected function dashboardCommissionTotal(Carbon $start, Carbon $end): float
    {
        $rate = $this->dashboard->commissionRate();
        $collected = 0.0;

        if (Schema::hasTable('wallet_transactions')) {
            $collected = (float) WalletTransaction::query()
                ->where('type', 'commission')
                ->whereBetween('created_at', [$start, $end])
                ->sum(DB::raw('ABS(amount_etb)'));
        }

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

    protected function orderCommission(ServiceOrder $order, float $rate): float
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

        return round((float) $order->price_etb * $rate, 2);
    }

    protected function payoutStatus(ServiceOrder $order): string
    {
        if ($order->top_up_paid) {
            return 'Paid';
        }

        if ($order->status === 'completed') {
            return 'Pending';
        }

        return 'Upcoming';
    }

    protected function providerTrend(int $providerUserId, Carbon $start, Carbon $end, float $rate): float
    {
        $duration = max(1, $start->diffInDays($end) + 1);
        $prevStart = $start->copy()->subDays($duration);
        $prevEnd = $start->copy()->subSecond();

        $current = (float) ServiceOrder::queryActive()
            ->where('provider_user_id', $providerUserId)
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$start, $end])
            ->sum('price_etb');

        $previous = (float) ServiceOrder::queryActive()
            ->where('provider_user_id', $providerUserId)
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$prevStart, $prevEnd])
            ->sum('price_etb');

        $currentCommission = $current * $rate;
        $previousCommission = $previous * $rate;

        if ($previousCommission <= 0) {
            return $currentCommission > 0 ? 100.0 : 0.0;
        }

        return round((($currentCommission - $previousCommission) / $previousCommission) * 100, 1);
    }

    protected function previousPeriod(Carbon $start, Carbon $end): array
    {
        $days = max(1, $start->diffInDays($end) + 1);

        return [
            $start->copy()->subDays($days)->startOfDay(),
            $start->copy()->subSecond(),
        ];
    }
}
