<?php

namespace App\Admin\Controllers;

use App\Http\Controllers\Controller;
use OpenAdmin\Admin\Layout\Content;
use OpenAdmin\Admin\Layout\Row;
use OpenAdmin\Admin\Widgets\Box;

use App\Models\User;
use App\Models\Provider;
use App\Models\CorporateClient;
use App\Models\CorporateServiceRequest;
use App\Models\Blog;

use App\Models\Complaint;
use App\Models\CustomerWallet;
use App\Models\EmergencyIncident;
use App\Models\OrderRating;
use App\Models\ProviderWallet;
use App\Models\ServiceOrder;
use App\Models\SupportTicket;
use App\Models\WalletTransaction;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class HomeController extends Controller
{
    /* ─────────── Entry point ─────────── */

    public function index(Content $content, Request $request)
    {
        $period = $request->query('period', 'month');
        $from   = $request->query('from');
        $to     = $request->query('to');

        [$start, $end] = $this->resolvePeriod($period, $from, $to);

        return $content
            ->title('TOLO Finds')
            ->description('Platform performance & operations')
            ->row($this->filterRow($period, $from, $to))
            ->row($this->kpiRow($start, $end))
            ->row($this->revenueRow($start, $end))
            ->row($this->trendRow())
            ->row($this->platformQueueRow())
            ->row($this->feedRow())
            ->row($this->completedJobsRow($start, $end));
    }

    protected function resolvePeriod(string $period, ?string $from, ?string $to): array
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
     |  FILTER BAR
     * ════════════════════════════════════════════════ */

    protected function filterRow(string $period, ?string $from, ?string $to): Row
    {
        $row = new Row();
        $row->column(12, new Box('', $this->styles() . $this->filterBarHtml($period, $from, $to)));
        return $row;
    }

    protected function filterBarHtml(string $period, ?string $from, ?string $to): string
    {
        // Route is: GET /admin → HomeController@index (name: admin.home)
        $base = route('admin.home');

        $presets = [
            'today' => 'Today',
            'week'  => 'This Week',
            'month' => 'This Month',
            'year'  => 'This Year',
        ];

        $pills = '';
        foreach ($presets as $key => $label) {
            $active = $period === $key;
            $pills .= '<a href="' . e($base . '?period=' . $key) . '" class="tf-pill' . ($active ? ' is-active' : '') . '">' . e($label) . '</a>';
        }

        $fromVal = e($from ?? now()->startOfMonth()->toDateString());
        $toVal   = e($to ?? now()->toDateString());

        return <<<HTML
        <form method="get" action="{$base}" class="tf-filter">
            {$pills}
            <span class="tf-sep">·</span>
            <label class="tf-date">
                <input type="date" name="from" value="{$fromVal}" aria-label="From date">
            </label>
            <label class="tf-date">
                <input type="date" name="to" value="{$toVal}" aria-label="To date">
            </label>
            <input type="hidden" name="period" value="custom">
            <button type="submit" class="tf-btn">Custom</button>
        </form>
        HTML;
    }

    /* ════════════════════════════════════════════════
     |  ROW 1 — KPI CARDS
     * ════════════════════════════════════════════════ */

    protected function kpiRow(Carbon $start, Carbon $end): Row
    {
        $row = new Row();

        $rate = $this->commissionRate();

        $completedQuery = ServiceOrder::query()
            ->where('status', 'completed')
            ->where('top_up_paid', true)
            ->whereBetween('updated_at', [$start, $end]);

        $completedCount = (clone $completedQuery)->count();
        $totalJobValue  = (float) (clone $completedQuery)->sum('price_etb');

        $tolo = $this->sumCommissionCollected($start, $end);
        if ($tolo <= 0 && $totalJobValue > 0) {
            $tolo = round($totalJobValue * $rate, 2);
        }

        $providerEarnings = round(max(0, $totalJobValue - $tolo), 2);

        $pendingJobs = ServiceOrder::query()
            ->where('status', 'completed')
            ->where('top_up_paid', false)
            ->count();

        $pendingCommission = round(
            (float) ServiceOrder::query()
                ->where('status', 'completed')
                ->where('top_up_paid', false)
                ->sum('price_etb') * $rate,
            2
        );

        $paidOut = $this->sumProviderPayouts($start, $end);

        $pendingWithdrawals = $this->safeCount(ProviderWallet::class, fn ($q) => $q->where('pending_withdrawal_etb', '>', 0));

        $row->column(3, $this->kpiCard(
            'Tolo Commission',
            $tolo,
            'From ' . number_format($completedCount) . ' completed jobs',
            'coins',
            '#059669'
        ));

        $row->column(3, $this->kpiCard(
            'Gross Job Value',
            $totalJobValue,
            'Provider share ' . $this->shortCurrency($providerEarnings),
            'briefcase',
            '#0ea5e9'
        ));

        $row->column(3, $this->kpiCard(
            'Pending Commission',
            $pendingCommission,
            number_format($pendingJobs) . ' jobs awaiting payment',
            'hourglass-half',
            '#f59e0b'
        ));

        $row->column(3, $this->kpiCard(
            'Paid to Providers',
            $paidOut,
            number_format($pendingWithdrawals) . ' pending withdrawals',
            'money-bill-transfer',
            '#6366f1'
        ));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  ROW 2 — REVENUE + WALLET
     * ════════════════════════════════════════════════ */

    protected function revenueRow(Carbon $start, Carbon $end): Row
    {
        $row = new Row();

        $rate = $this->commissionRate();

        $totalJobValue = (float) ServiceOrder::query()
            ->where('status', 'completed')->where('top_up_paid', true)
            ->sum('price_etb');

        $tolo = $this->sumCommissionCollected(null, null);
        if ($tolo <= 0 && $totalJobValue > 0) {
            $tolo = round($totalJobValue * $rate, 2);
        }
        $providerEarnings = round(max(0, $totalJobValue - $tolo), 2);

        $refunds = Schema::hasTable('wallet_transactions')
            ? (float) WalletTransaction::query()->where('type', 'refund')->sum(DB::raw('ABS(amount_etb)'))
            : 0.0;

        $pendingCommission = round(
            (float) ServiceOrder::query()
                ->where('status', 'completed')->where('top_up_paid', false)
                ->sum('price_etb') * $rate,
            2
        );

        $pendingPayouts = Schema::hasTable('provider_wallets')
            ? (float) ProviderWallet::query()->sum('pending_withdrawal_etb')
            : 0.0;

        $breakdown = [
            ['Gross job value',    $this->currency($totalJobValue)],
            ['Tolo commission',    $this->currency($tolo)],
            ['Provider earnings',  $this->currency($providerEarnings)],
            ['Refunds issued',     '− ' . $this->currency($refunds)],
            ['Net Tolo revenue',   $this->currency(round($tolo - $refunds, 2))],
            ['Pending commission', $this->currency($pendingCommission)],
            ['Pending payouts',    $this->currency($pendingPayouts)],
            ['Cancelled jobs',     number_format($this->safeCount(ServiceOrder::class, fn ($q) => $q->where('status', 'cancelled')))],
        ];

        $row->column(7, $this->listCard(
            'Revenue Breakdown',
            'All-time lifetime figures',
            $breakdown,
            ['Net Tolo revenue', 'Refunds issued']
        ));

        $wallet = [
            ['Customer balances', $this->currency(Schema::hasTable('customer_wallets') ? (float) CustomerWallet::query()->sum('balance_etb') : 0)],
            ['Provider balances', $this->currency(Schema::hasTable('provider_wallets') ? (float) ProviderWallet::query()->sum('balance_etb') : 0)],
            ['Pending payouts',   $this->currency(Schema::hasTable('provider_wallets') ? (float) ProviderWallet::query()->sum('pending_withdrawal_etb') : 0)],
        ];

        $row->column(5, $this->listCard('Wallet Snapshot', 'Balances across the platform', $wallet, ['Pending payouts']));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  ROW 3 — 14-DAY TREND
     * ════════════════════════════════════════════════ */

    protected function trendRow(): Row
    {
        $row = new Row();

        $labels = $users = $providers = $requests = [];

        for ($i = 13; $i >= 0; $i--) {
            $day = Carbon::today()->subDays($i);
            $labels[]    = $day->format('M j');
            $users[]     = $this->safeCount(User::class, fn ($q) => $q->whereDate('created_at', $day));
            $providers[] = $this->providerCount(fn ($q) => $q->whereDate('created_at', $day));
            $requests[]  = $this->safeCount(CorporateServiceRequest::class, fn ($q) => $q->whereDate('created_at', $day));
        }

        $html = <<<HTML
        <div class="tf-chart-wrap">
            <div class="tf-chart-legend">
                <span><i style="background:#0ea5e9"></i> Users</span>
                <span><i style="background:#6366f1"></i> Providers</span>
                <span><i style="background:#10b981"></i> Requests</span>
            </div>
            <canvas id="trendChart" height="120"></canvas>
        </div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
        document.addEventListener("DOMContentLoaded", function() {
            const el = document.getElementById("trendChart");
            if (!el || el.chartInitialized) return;
            el.chartInitialized = true;
            new Chart(el.getContext("2d"), {
                type: "line",
                data: {
                    labels: {$this->json($labels)},
                    datasets: [
                        { label: "Users",     data: {$this->json($users)},     borderColor: "#0ea5e9", backgroundColor: "rgba(14,165,233,.08)", tension: .35, borderWidth: 2, pointRadius: 0, fill: true },
                        { label: "Providers", data: {$this->json($providers)}, borderColor: "#6366f1", backgroundColor: "rgba(99,102,241,.08)", tension: .35, borderWidth: 2, pointRadius: 0, fill: true },
                        { label: "Requests",  data: {$this->json($requests)},  borderColor: "#10b981", backgroundColor: "rgba(16,185,129,.08)", tension: .35, borderWidth: 2, pointRadius: 0, fill: true }
                    ]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    interaction: { intersect: false, mode: "index" },
                    plugins: { legend: { display: false }, tooltip: { padding: 10, cornerRadius: 8, boxPadding: 6 } },
                    scales: {
                        x: { grid: { display: false }, ticks: { font: { size: 11 }, color: "#94a3b8" } },
                        y: { beginAtZero: true, grid: { color: "#f1f5f9", drawBorder: false }, ticks: { precision: 0, font: { size: 11 }, color: "#94a3b8" } }
                    }
                }
            });
        });
        </script>
        HTML;

        $row->column(12, $this->cardWrap('Growth — Last 14 Days', 'New users, providers and corporate requests per day', $html));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  ROW 4 — PLATFORM HEALTH QUEUES
     * ════════════════════════════════════════════════ */

    protected function platformQueueRow(): Row
    {
        $row = new Row();

        $complaints = $this->safeGet(Complaint::class, fn ($q) => $q->whereIn('status', ['open', 'investigating'])->oldest()->limit(4));

        $row->column(4, $this->queueCard(
            'Open Complaints',
            'Needs review',
            $complaints->map(fn ($c) => [
                'title'    => $c->subject ?? ('Complaint #' . $c->id),
                'subtitle' => $c->status ?? '—',
            ])->all()
        ));

        $tickets = $this->safeGet(SupportTicket::class, fn ($q) => $q->whereIn('status', ['open', 'pending'])->oldest()->limit(4));

        $row->column(4, $this->queueCard(
            'Open Tickets',
            'Support requests',
            $tickets->map(fn ($t) => [
                'title'    => $t->subject ?? ('Ticket #' . $t->id),
                'subtitle' => $t->status ?? '—',
            ])->all()
        ));

        $emergencies = $this->safeGet(EmergencyIncident::class, fn ($q) => $q->where('status', 'open')->latest()->limit(4));

        $row->column(4, $this->queueCard(
            'Open Emergencies',
            'Active incidents',
            $emergencies->map(fn ($e) => [
                'title'    => $e->title ?? ('Incident #' . $e->id),
                'subtitle' => $e->status ?? '—',
            ])->all()
        ));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  ROW 5 — LIVE FEED
     * ════════════════════════════════════════════════ */

    protected function feedRow(): Row
    {
        $row = new Row();

        $feed = $this->liveFeed(12);
        $html = '';

        if (empty($feed)) {
            $html = '<div class="tf-empty">No activity yet.</div>';
        } else {
            $html = '<ul class="tf-feed">';
            foreach ($feed as $item) {
                [$icon, $tone] = match ($item['type']) {
                    'booking'    => ['calendar', 'sky'],
                    'commission' => ['coins', 'emerald'],
                    'payment'    => ['wallet', 'indigo'],
                    'review'     => ['star', 'amber'],
                    default      => ['activity', 'slate'],
                };
                $html .= '<li class="tf-feed-item">';
                $html .= '<span class="tf-feed-icon tf-tone-' . $tone . '"><i class="fa fa-' . $icon . '"></i></span>';
                $html .= '<span class="tf-feed-text">' . e($item['text']) . '</span>';
                $html .= '<span class="tf-feed-time">' . e(optional($item['at'])->diffForHumans() ?? '—') . '</span>';
                $html .= '</li>';
            }
            $html .= '</ul>';
        }

        $row->column(12, $this->cardWrap('Live Feed', 'Recent platform activity', $html));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  ROW 6 — COMPLETED JOBS
     * ════════════════════════════════════════════════ */

    protected function completedJobsRow(Carbon $start, Carbon $end): Row
    {
        $row = new Row();

        $jobs = $this->completedJobs(10, $start, $end);

        if (empty($jobs)) {
            $row->column(12, $this->cardWrap('Recent Completed Jobs', '', '<div class="tf-empty">No completed jobs in this period.</div>'));
            return $row;
        }

        $html  = '<div class="tf-table-wrap"><table class="tf-table"><thead><tr>';
        $html .= '<th>Service</th><th>Customer</th><th>Provider</th>';
        $html .= '<th class="ta-r">Price</th><th class="ta-r">Commission</th><th class="ta-r">Provider Net</th>';
        $html .= '<th>Payment</th>';
        $html .= '</tr></thead><tbody>';

        foreach ($jobs as $j) {
            $badge = $j['payment_status'] === 'Paid' ? 'is-paid' : 'is-pending';

            $html .= '<tr>';
            $html .= '<td class="tf-td-strong">' . e($j['order']->service_name ?? '—') . '</td>';
            $html .= '<td>' . e(optional($j['order']->user)->full_name ?? '—') . '</td>';
            $html .= '<td>' . e(optional($j['order']->providerUser)->full_name ?? '—') . '</td>';
            $html .= '<td class="ta-r">' . e($this->currency($j['job_price'])) . '</td>';
            $html .= '<td class="ta-r tf-td-accent">' . e($this->currency($j['commission'])) . '</td>';
            $html .= '<td class="ta-r">' . e($this->currency($j['provider_earnings'])) . '</td>';
            $html .= '<td><span class="tf-badge ' . $badge . '">' . e($j['payment_status']) . '</span></td>';
            $html .= '</tr>';
        }

        $html .= '</tbody></table></div>';

        $row->column(12, $this->cardWrap('Recent Completed Jobs', 'Last ' . count($jobs) . ' completed orders', $html));

        return $row;
    }

    /* ════════════════════════════════════════════════
     |  DATA METHODS
     * ════════════════════════════════════════════════ */

    protected function commissionRate(): float
    {
        // Keep in sync with ProviderWalletService::platformCommissionRate()
        return 0.15;
    }

    protected function sumCommissionCollected(?Carbon $start, ?Carbon $end): float
    {
        if (! Schema::hasTable('wallet_transactions')) return 0.0;
        $q = WalletTransaction::query()->where('type', 'commission');
        if ($start && $end) $q->whereBetween('created_at', [$start, $end]);
        return (float) $q->sum(DB::raw('ABS(amount_etb)'));
    }

    protected function sumProviderPayouts(?Carbon $start, ?Carbon $end): float
    {
        if (! Schema::hasTable('wallet_transactions')) return 0.0;
        $q = WalletTransaction::query()->where('type', 'withdrawal');
        if ($start && $end) $q->whereBetween('created_at', [$start, $end]);
        return (float) $q->sum(DB::raw('ABS(amount_etb)'));
    }

    protected function liveFeed(int $limit = 12): array
    {
        $feed = [];

        foreach (ServiceOrder::query()->orderByDesc('created_at')->limit(6)->get() as $o) {
            $feed[] = [
                'at'   => $o->created_at,
                'type' => 'booking',
                'text' => "Booking {$o->status}: {$o->service_name} (#{$o->id})",
            ];
        }

        if (Schema::hasTable('wallet_transactions')) {
            foreach (WalletTransaction::query()->orderByDesc('created_at')->limit(6)->get() as $tx) {
                $feed[] = [
                    'at'   => $tx->created_at,
                    'type' => $tx->type === 'commission' ? 'commission' : 'payment',
                    'text' => ucfirst(str_replace('_', ' ', $tx->type)) . ' · ETB ' . number_format(abs((float) $tx->amount_etb), 0),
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

    protected function completedJobs(int $limit, Carbon $start, Carbon $end): array
    {
        $rate = $this->commissionRate();

        return ServiceOrder::query()
            ->with(['user:id,full_name,phone', 'providerUser:id,full_name,phone'])
            ->where('status', 'completed')
            ->whereBetween('updated_at', [$start, $end])
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get()
            ->map(function (ServiceOrder $order) use ($rate) {
                $price = (float) $order->price_etb;

                $commission = 0.0;
                if (Schema::hasTable('wallet_transactions')) {
                    $tx = WalletTransaction::query()
                        ->where('type', 'commission')
                        ->where('reference', $order->id)
                        ->first();
                    if ($tx) $commission = round(abs((float) $tx->amount_etb), 2);
                }
                if ($commission <= 0) $commission = round($price * $rate, 2);

                return [
                    'order'             => $order,
                    'job_price'         => $price,
                    'commission'        => $commission,
                    'provider_earnings' => round(max(0, $price - $commission), 2),
                    'payment_status'    => $order->top_up_paid ? 'Paid' : 'Pending payment',
                ];
            })
            ->all();
    }

    /* ════════════════════════════════════════════════
     |  SAFE QUERY HELPERS
     * ════════════════════════════════════════════════ */

    protected function safeCount(string $modelClass, ?callable $filter = null): int
    {
        try {
            $model = new $modelClass;
            if (! Schema::hasTable($model->getTable())) return 0;
            $q = $modelClass::query();
            if ($filter) $filter($q);
            return (int) $q->count();
        } catch (\Throwable $e) { return 0; }
    }

    protected function safeGet(string $modelClass, ?callable $filter = null)
    {
        try {
            $model = new $modelClass;
            if (! Schema::hasTable($model->getTable())) return collect();
            $q = $modelClass::query();
            if ($filter) $filter($q);
            return $q->get();
        } catch (\Throwable $e) { return collect(); }
    }

    protected function providerCount(?callable $filter = null): int
    {
        if (Schema::hasTable((new Provider)->getTable())) {
            return $this->safeCount(Provider::class, $filter);
        }
        return $this->safeCount(User::class, function ($q) use ($filter) {
            $q->where('role', 'provider');
            if ($filter) $filter($q);
        });
    }

    /* ════════════════════════════════════════════════
     |  UI BUILDERS
     * ════════════════════════════════════════════════ */

    protected function kpiCard(string $label, $value, string $sub, string $icon, string $accent): Box
    {
        $formatted = $this->currency($value);
        $tint = $this->tint($accent);
        $labelEsc = e($label);
        $subEsc = e($sub);
        $iconEsc = e($icon);

        $html = <<<HTML
        <div class="tf-kpi">
            <div class="tf-kpi-head">
                <span class="tf-kpi-label">{$labelEsc}</span>
                <span class="tf-kpi-icon" style="background:{$tint};color:{$accent};"><i class="fa fa-{$iconEsc}"></i></span>
            </div>
            <div class="tf-kpi-value">{$formatted}</div>
            <div class="tf-kpi-sub">{$subEsc}</div>
        </div>
        HTML;

        $box = new Box('', $html);
        $box->style('default');
        return $box;
    }

    protected function listCard(string $title, string $subtitle, array $rows, array $highlight = []): Box
    {
        $html = '<div class="tf-list">';
        foreach ($rows as [$label, $value]) {
            $isHighlight = in_array($label, $highlight, true);
            $html .= '<div class="tf-list-row' . ($isHighlight ? ' is-hl' : '') . '">';
            $html .= '<span class="tf-list-label">' . e($label) . '</span>';
            $html .= '<span class="tf-list-value">' . e($value) . '</span>';
            $html .= '</div>';
        }
        $html .= '</div>';
        return $this->cardWrap($title, $subtitle, $html);
    }

    protected function queueCard(string $title, string $subtitle, array $items): Box
    {
        if (empty($items)) {
            return $this->cardWrap($title, $subtitle, '<div class="tf-empty">All clear — nothing pending.</div>');
        }

        $html = '<ul class="tf-queue">';
        foreach ($items as $item) {
            $html .= '<li class="tf-queue-item">';
            $html .= '<div class="tf-queue-dot"></div>';
            $html .= '<div class="tf-queue-body">';
            $html .= '<div class="tf-queue-title">' . e($item['title']) . '</div>';
            $html .= '<div class="tf-queue-sub">' . e($item['subtitle']) . '</div>';
            $html .= '</div>';
            $html .= '</li>';
        }
        $html .= '</ul>';
        return $this->cardWrap($title, $subtitle, $html);
    }

    protected function cardWrap(string $title, string $subtitle, string $body): Box
    {
        $head  = '<div class="tf-card-head">';
        $head .= '<div>';
        $head .= '<div class="tf-card-title">' . e($title) . '</div>';
        if ($subtitle) $head .= '<div class="tf-card-sub">' . e($subtitle) . '</div>';
        $head .= '</div>';
        $head .= '</div>';

        $html = '<div class="tf-card">' . $head . '<div class="tf-card-body">' . $body . '</div></div>';
        $box = new Box('', $html);
        $box->style('default');
        return $box;
    }

    /* ════════════════════════════════════════════════
     |  STYLES
     * ════════════════════════════════════════════════ */

    protected function styles(): string
    {
        static $injected = false;
        if ($injected) return '';
        $injected = true;

        return <<<HTML
        <style>
        /* ---------- Layout ---------- */
        .content-wrapper { background:#f8fafc; }
        .row { margin-bottom: 4px; }
        .col-md-3, .col-md-4, .col-md-5, .col-md-6, .col-md-7, .col-md-12 { margin-bottom: 16px; }

        /* ---------- Filter bar ---------- */
        .tf-filter { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:14px 16px; background:#fff; border-radius:10px; border:1px solid #e5e7eb; margin:0; }
        .tf-pill { display:inline-flex; align-items:center; height:34px; padding:0 16px; border-radius:999px; font-size:13px; font-weight:500; color:#475569; background:#fff; border:1px solid #e5e7eb; text-decoration:none; transition:all .15s ease; }
        .tf-pill:hover { background:#f8fafc; color:#0f172a; border-color:#cbd5e1; text-decoration:none; }
        .tf-pill:focus-visible { outline:2px solid #059669; outline-offset:2px; }
        .tf-pill.is-active { background:#059669; color:#fff; border-color:#059669; font-weight:600; }
        .tf-pill.is-active:hover { background:#047857; border-color:#047857; color:#fff; }
        .tf-date { display:inline-flex; align-items:center; height:34px; padding:0 4px 0 14px; border-radius:999px; border:1px solid #e5e7eb; background:#fff; color:#334155; font-size:13px; }
        .tf-date input { border:0; outline:0; background:transparent; font-size:13px; color:#334155; width:130px; padding:0 8px 0 0; font-variant-numeric:tabular-nums; }
        .tf-date input::-webkit-calendar-picker-indicator { cursor:pointer; opacity:.6; }
        .tf-date input::-webkit-calendar-picker-indicator:hover { opacity:1; }
        .tf-sep { color:#cbd5e1; margin:0 2px; }
        .tf-btn { display:inline-flex; align-items:center; height:34px; padding:0 18px; border-radius:999px; font-size:13px; font-weight:600; color:#fff; background:#0f172a; border:1px solid #0f172a; text-decoration:none; cursor:pointer; transition:all .15s ease; }
        .tf-btn:hover { background:#1e293b; color:#fff; }
        .tf-btn:focus-visible { outline:2px solid #059669; outline-offset:2px; }

        /* ---------- Cards ---------- */
        .tf-card { background:#fff; border:1px solid #e5e7eb; border-radius:12px; overflow:hidden; transition:box-shadow .15s ease; }
        .tf-card:hover { box-shadow: 0 4px 12px rgba(15,23,42,.04); }
        .tf-card-head { display:flex; align-items:flex-start; justify-content:space-between; padding:16px 18px 10px; }
        .tf-card-title { font-size:14px; font-weight:600; color:#0f172a; letter-spacing:-.01em; }
        .tf-card-sub { font-size:12px; color:#94a3b8; margin-top:2px; }
        .tf-card-body { padding: 4px 18px 16px; }

        /* ---------- KPI ---------- */
        .tf-kpi { padding: 16px 18px 18px; }
        .tf-kpi-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
        .tf-kpi-label { font-size:11px; font-weight:600; color:#64748b; text-transform:uppercase; letter-spacing:.6px; }
        .tf-kpi-icon { width:30px; height:30px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px; }
        .tf-kpi-value { font-size:28px; font-weight:700; color:#0f172a; line-height:1.1; letter-spacing:-.02em; font-variant-numeric: tabular-nums; }
        .tf-kpi-sub { font-size:12px; color:#94a3b8; margin-top:6px; }

        /* ---------- List card ---------- */
        .tf-list { display:flex; flex-direction:column; }
        .tf-list-row { display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #f1f5f9; font-size:13px; }
        .tf-list-row:last-child { border-bottom:0; }
        .tf-list-label { color:#64748b; }
        .tf-list-value { color:#0f172a; font-weight:600; font-variant-numeric: tabular-nums; }
        .tf-list-row.is-hl .tf-list-value { color:#059669; }

        /* ---------- Queue ---------- */
        .tf-queue { list-style:none; padding:0; margin:0; }
        .tf-queue-item { display:flex; gap:12px; align-items:flex-start; padding:12px 0; border-bottom:1px solid #f1f5f9; }
        .tf-queue-item:last-child { border-bottom:0; }
        .tf-queue-dot { width:6px; height:6px; border-radius:50%; background:#f59e0b; margin-top:7px; flex-shrink:0; }
        .tf-queue-title { font-size:13px; font-weight:600; color:#1e293b; }
        .tf-queue-sub { font-size:12px; color:#94a3b8; margin-top:2px; }

        /* ---------- Feed ---------- */
        .tf-feed { list-style:none; padding:0; margin:0; }
        .tf-feed-item { display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid #f1f5f9; font-size:13px; }
        .tf-feed-item:last-child { border-bottom:0; }
        .tf-feed-icon { width:26px; height:26px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:11px; flex-shrink:0; }
        .tf-feed-text { flex:1; color:#1e293b; }
        .tf-feed-time { font-size:11px; color:#94a3b8; white-space:nowrap; }
        .tf-tone-sky     { background:#e0f2fe; color:#0284c7; }
        .tf-tone-emerald { background:#d1fae5; color:#059669; }
        .tf-tone-indigo  { background:#e0e7ff; color:#4f46e5; }
        .tf-tone-amber   { background:#fef3c7; color:#d97706; }
        .tf-tone-slate   { background:#f1f5f9; color:#64748b; }

        /* ---------- Chart ---------- */
        .tf-chart-wrap { padding: 6px 8px 0; height: 260px; position: relative; }
        .tf-chart-legend { display:flex; gap:16px; font-size:12px; color:#64748b; padding:8px 4px; }
        .tf-chart-legend span { display:inline-flex; align-items:center; gap:6px; }
        .tf-chart-legend i { width:8px; height:8px; border-radius:2px; display:inline-block; }

        /* ---------- Table ---------- */
        .tf-table-wrap { overflow-x:auto; margin: 0 -18px; padding: 0 18px; }
        .tf-table { width:100%; border-collapse:collapse; font-size:13px; }
        .tf-table thead th { text-align:left; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.5px; color:#94a3b8; padding:10px 8px; border-bottom:1px solid #e5e7eb; white-space:nowrap; }
        .tf-table tbody td { padding:12px 8px; border-bottom:1px solid #f1f5f9; color:#334155; white-space:nowrap; }
        .tf-table tbody tr:last-child td { border-bottom:0; }
        .tf-table tbody tr:hover { background:#f8fafc; }
        .tf-td-strong { font-weight:600; color:#0f172a; }
        .tf-td-accent { color:#059669; font-weight:600; font-variant-numeric: tabular-nums; }
        .ta-r { text-align:right; font-variant-numeric: tabular-nums; }
        .tf-badge { display:inline-flex; align-items:center; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:600; }
        .tf-badge.is-paid { background:#d1fae5; color:#065f46; }
        .tf-badge.is-pending { background:#fef3c7; color:#92400e; }

        /* ---------- Empty ---------- */
        .tf-empty { padding: 24px 0; text-align:center; color:#94a3b8; font-size:13px; }
        </style>
        HTML;
    }

    /* ════════════════════════════════════════════════
     |  FORMATTERS
     * ════════════════════════════════════════════════ */

    protected function currency($value): string
    {
        if (!is_numeric($value)) return (string) $value;
        return 'ETB ' . number_format((float) $value, 0);
    }

    protected function shortCurrency($value): string
    {
        $n = (float) $value;
        if ($n >= 1_000_000) return 'ETB ' . number_format($n / 1_000_000, 1) . 'M';
        if ($n >= 1_000)     return 'ETB ' . number_format($n / 1_000, 1) . 'K';
        return 'ETB ' . number_format($n, 0);
    }

    protected function tint(string $hex): string
    {
        $hex = ltrim($hex, '#');
        if (strlen($hex) === 3) $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
        if (strlen($hex) !== 6) return '#f1f5f9';
        [$r, $g, $b] = [hexdec(substr($hex, 0, 2)), hexdec(substr($hex, 2, 2)), hexdec(substr($hex, 4, 2))];
        $blend = fn ($c) => (int) round($c * 0.12 + 255 * 0.88);
        return sprintf('#%02x%02x%02x', $blend($r), $blend($g), $blend($b));
    }

    protected function json($value): string
    {
        return json_encode($value, JSON_UNESCAPED_SLASHES);
    }
}