import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import {
    BarChart3,
    TrendingUp,
    Wallet,
    AlertTriangle,
    CheckCircle2,
    Clock,
    Star,
    Ticket,
    Activity,
    Calendar,
    ArrowUpRight,
} from 'lucide-react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

/* ---------- Types ---------- */

interface CommissionStats {
    period: string;
    period_label: string;
    from: string;
    to: string;
    tolo_revenue: number;
    completed_jobs: number;
    total_job_value: number;
    tolo_commission: number;
    pending_commission: number;
    pending_payments_count: number;
    paid_out_providers: number;
    provider_earnings: number;
    commission_rate: number;
    all_time_revenue: number;
    all_time_job_value: number;
    orders_active: number;
    orders_cancelled: number;
    pending_withdrawals: number;
    pending_withdrawals_etb: number;
    open_complaints: number;
    open_tickets: number;
    open_emergencies: number;
}

interface RevenueBreakdown {
    completed_jobs: number;
    total_job_value: number;
    tolo_commission: number;
    provider_earnings: number;
    refunds: number;
    cancelled_jobs: number;
    pending_payments: number;
    pending_commission: number;
    pending_provider_payouts: number;
    paid_out_providers: number;
    net_tolo_revenue: number;
}

interface ChartPoint {
    label: string;
    value: number;
}

interface CompletedJob {
    order: {
        id: number;
        service_name: string;
        price_etb: number;
        updated_at: string;
        user?: { full_name: string; phone: string };
        providerUser?: { full_name: string; phone: string };
    };
    job_price: number;
    commission: number;
    provider_earnings: number;
    payment_status: string;
}

interface FeedItem {
    at: string;
    type: string;
    text: string;
}

interface WalletSnapshot {
    customer_balances: number;
    provider_balances: number;
    pending_payouts: number;
}

interface Props {
    stats: CommissionStats;
    breakdown: RevenueBreakdown;
    revenueChart: ChartPoint[];
    charts: {
        revenue: ChartPoint[];
        daily_bookings: ChartPoint[];
        top_services: ChartPoint[];
        completion_rate: number;
    };
    completedJobs: CompletedJob[];
    recentOrders: any[];
    feed: FeedItem[];
    wallet: WalletSnapshot;
    period: string;
    from: string | null;
    to: string | null;
}

/* ---------- Helpers ---------- */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtShortETB = (n: number) => {
    if (n >= 1_000_000) return `ETB ${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `ETB ${(n / 1_000).toFixed(1)}K`;
    return `ETB ${n.toFixed(0)}`;
};

const feedIcon = (type: string) => {
    switch (type) {
        case 'booking':
            return <Clock size={14} className="text-sky-500" />;
        case 'commission':
            return <TrendingUp size={14} className="text-emerald-500" />;
        case 'payment':
            return <Wallet size={14} className="text-indigo-500" />;
        case 'review':
            return <Star size={14} className="text-amber-500" />;
        default:
            return <Activity size={14} className="text-muted-foreground" />;
    }
};

const feedTone = (type: string) => {
    switch (type) {
        case 'booking':
            return 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400';
        case 'commission':
            return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400';
        case 'payment':
            return 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400';
        case 'review':
            return 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400';
        default:
            return 'bg-muted text-muted-foreground';
    }
};

/* ---------- Small components ---------- */

function StatCard({
    title,
    value,
    sub,
    icon: Icon,
    accent = 'text-foreground',
    tint = 'bg-muted text-muted-foreground',
}: {
    title: string;
    value: string | number;
    sub?: string;
    icon: React.ElementType;
    accent?: string;
    tint?: string;
}) {
    return (
        <Card className="transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {title}
                </CardTitle>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tint}`}>
                    <Icon size={14} />
                </span>
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold tracking-tight tabular-nums ${accent}`}>
                    {value}
                </div>
                {sub && (
                    <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
                )}
            </CardContent>
        </Card>
    );
}

function BarList({
    data,
    formatter = fmtShortETB,
}: {
    data: ChartPoint[];
    formatter?: (n: number) => string;
}) {
    const max = Math.max(...data.map((d) => d.value), 1);
    return (
        <div className="space-y-3">
            {data.map((p, i) => (
                <div key={i}>
                    <div className="mb-1 flex justify-between text-xs">
                        <span className="text-muted-foreground">{p.label}</span>
                        <span className="font-medium tabular-nums">
                            {formatter(p.value)}
                        </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${(p.value / max) * 100}%` }}
                        />
                    </div>
                </div>
            ))}
            {data.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    No data
                </p>
            )}
        </div>
    );
}

function SimpleBarChart({
    data,
    formatter = fmtShortETB,
}: {
    data: ChartPoint[];
    formatter?: (n: number) => string;
}) {
    const max = Math.max(...data.map((d) => d.value), 1);
    return (
        <div className="flex h-40 items-end gap-1">
            {data.map((p, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div
                        className="w-full rounded-t bg-primary/80 transition-all hover:bg-primary"
                        style={{
                            height: `${(p.value / max) * 100}%`,
                            minHeight: 2,
                        }}
                        title={`${p.label}: ${formatter(p.value)}`}
                    />
                    <span className="w-full truncate text-center text-[10px] text-muted-foreground">
                        {p.label}
                    </span>
                </div>
            ))}
            {data.length === 0 && (
                <p className="w-full py-6 text-center text-sm text-muted-foreground">
                    No data
                </p>
            )}
        </div>
    );
}

function Row({
    label,
    value,
    accent,
}: {
    label: string;
    value: string | number;
    accent?: string;
}) {
    return (
        <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={`font-medium tabular-nums ${accent ?? ''}`}>
                {value}
            </span>
        </div>
    );
}

/* ---------- Period pills ---------- */

const PERIOD_PRESETS = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'year', label: 'This Year' },
] as const;

function PeriodFilter({
    period,
    from,
    to,
}: {
    period: string;
    from: string | null;
    to: string | null;
}) {
    const [customFrom, setCustomFrom] = useState(from ?? '');
    const [customTo, setCustomTo] = useState(to ?? '');

    const go = (next: string, extra: Record<string, string> = {}) => {
        router.get(
            '/analytics',
            { period: next, ...extra },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
            {PERIOD_PRESETS.map((p) => {
                const active = period === p.key;
                return (
                    <button
                        key={p.key}
                        type="button"
                        onClick={() => go(p.key)}
                        className={`inline-flex h-9 items-center rounded-full border px-4 text-[13px] font-medium transition-colors ${
                            active
                                ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'border-border bg-background text-foreground hover:bg-muted'
                        }`}
                    >
                        {p.label}
                    </button>
                );
            })}

            <span className="mx-1 hidden text-muted-foreground sm:inline">·</span>

            <label className="inline-flex h-9 items-center gap-2 rounded-full border bg-background px-3 text-[13px]">
                <Calendar size={13} className="text-muted-foreground" />
                <input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="border-0 bg-transparent text-foreground outline-none tabular-nums"
                />
            </label>

            <label className="inline-flex h-9 items-center gap-2 rounded-full border bg-background px-3 text-[13px]">
                <Calendar size={13} className="text-muted-foreground" />
                <input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="border-0 bg-transparent text-foreground outline-none tabular-nums"
                />
            </label>

            <button
                type="button"
                onClick={() =>
                    go('custom', { from: customFrom, to: customTo })
                }
                disabled={!customFrom || !customTo}
                className="inline-flex h-9 items-center rounded-full bg-slate-900 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
                Custom
            </button>
        </div>
    );
}

/* ---------- Main ---------- */

export default function AnalyticsIndex({
    stats,
    breakdown,
    revenueChart,
    charts,
    completedJobs,
    feed,
    wallet,
    period,
    from,
    to,
}: Props) {
    return (
        <AppLayout>
            <Head title="Analytics" />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <BarChart3 className="text-emerald-600" />
                            Analytics Dashboard
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {stats.period_label} · {stats.from} → {stats.to} ·
                            Commission {stats.commission_rate}%
                        </p>
                    </div>
                </div>

                {/* Filter */}
                <PeriodFilter period={period} from={from} to={to} />

                {/* Primary KPIs */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Tolo Commission"
                        value={fmtETB(stats.tolo_commission)}
                        sub={`${stats.completed_jobs} completed jobs`}
                        icon={TrendingUp}
                        accent="text-emerald-600"
                        tint="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40"
                    />
                    <StatCard
                        title="Gross Job Value"
                        value={fmtETB(stats.total_job_value)}
                        sub={`Provider earnings ${fmtShortETB(stats.provider_earnings)}`}
                        icon={Wallet}
                        tint="bg-sky-50 text-sky-600 dark:bg-sky-950/40"
                    />
                    <StatCard
                        title="Pending Commission"
                        value={fmtETB(stats.pending_commission)}
                        sub={`${stats.pending_payments_count} unpaid jobs`}
                        icon={Clock}
                        accent="text-amber-600"
                        tint="bg-amber-50 text-amber-600 dark:bg-amber-950/40"
                    />
                    <StatCard
                        title="Paid to Providers"
                        value={fmtETB(stats.paid_out_providers)}
                        sub={`${stats.pending_withdrawals} pending withdrawals`}
                        icon={CheckCircle2}
                        tint="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40"
                    />
                </div>

                {/* Secondary KPIs */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Active Orders"
                        value={stats.orders_active}
                        icon={Activity}
                        tint="bg-sky-50 text-sky-600 dark:bg-sky-950/40"
                    />
                    <StatCard
                        title="Cancelled"
                        value={stats.orders_cancelled}
                        icon={AlertTriangle}
                        tint="bg-rose-50 text-rose-600 dark:bg-rose-950/40"
                    />
                    <StatCard
                        title="Open Complaints"
                        value={stats.open_complaints}
                        icon={AlertTriangle}
                        accent="text-rose-600"
                        tint="bg-rose-50 text-rose-600 dark:bg-rose-950/40"
                    />
                    <StatCard
                        title="Open Tickets"
                        value={stats.open_tickets}
                        icon={Ticket}
                        tint="bg-amber-50 text-amber-600 dark:bg-amber-950/40"
                    />
                </div>

                {/* Charts */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">
                                Revenue ({stats.period_label})
                            </CardTitle>
                            <CardDescription>
                                Commission collected over time
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <SimpleBarChart data={revenueChart} />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">
                                Daily Bookings (14d)
                            </CardTitle>
                            <CardDescription>
                                New service orders per day
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <SimpleBarChart
                                data={charts.daily_bookings}
                                formatter={(n) => String(n)}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">Top Services</CardTitle>
                            <CardDescription>
                                Most booked service types
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <BarList
                                data={charts.top_services}
                                formatter={(n) => String(n)}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">
                                Revenue Breakdown
                            </CardTitle>
                            <CardDescription>All-time split</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Row
                                label="Completed jobs"
                                value={breakdown.completed_jobs}
                            />
                            <Row
                                label="Total job value"
                                value={fmtETB(breakdown.total_job_value)}
                            />
                            <Row
                                label="Tolo commission"
                                value={fmtETB(breakdown.tolo_commission)}
                            />
                            <Row
                                label="Provider earnings"
                                value={fmtETB(breakdown.provider_earnings)}
                            />
                            <Row
                                label="Refunds"
                                value={fmtETB(breakdown.refunds)}
                                accent="text-rose-600"
                            />
                            <Row
                                label="Net Tolo revenue"
                                value={fmtETB(breakdown.net_tolo_revenue)}
                                accent="text-emerald-600"
                            />
                            <Row
                                label="Pending payouts"
                                value={fmtETB(breakdown.pending_provider_payouts)}
                            />
                            <Row
                                label="Completion rate"
                                value={`${charts.completion_rate}%`}
                            />
                        </CardContent>
                    </Card>
                </div>

                {/* Wallet + Feed */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">
                                Wallet Snapshot
                            </CardTitle>
                            <CardDescription>
                                Balances across the platform
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Row
                                label="Customer balances"
                                value={fmtETB(wallet.customer_balances)}
                            />
                            <Row
                                label="Provider balances"
                                value={fmtETB(wallet.provider_balances)}
                            />
                            <Row
                                label="Pending payouts"
                                value={fmtETB(wallet.pending_payouts)}
                                accent="text-amber-600"
                            />
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-sm">Live Feed</CardTitle>
                            <CardDescription>Latest activity</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
                                {feed.map((f, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted/50"
                                    >
                                        <span
                                            className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${feedTone(
                                                f.type,
                                            )}`}
                                        >
                                            {feedIcon(f.type)}
                                        </span>
                                        <span className="flex-1 leading-snug">
                                            {f.text}
                                        </span>
                                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                                            {new Date(f.at).toLocaleString()}
                                        </span>
                                    </li>
                                ))}
                                {feed.length === 0 && (
                                    <li className="py-6 text-center text-sm text-muted-foreground">
                                        No activity yet.
                                    </li>
                                )}
                            </ul>
                        </CardContent>
                    </Card>
                </div>

                {/* Completed Jobs */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            Recent Completed Jobs
                        </CardTitle>
                        <CardDescription>
                            Last {completedJobs.length} completed orders
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="px-2 py-2 font-semibold">
                                            Service
                                        </th>
                                        <th className="px-2 py-2 font-semibold">
                                            Customer
                                        </th>
                                        <th className="px-2 py-2 font-semibold">
                                            Provider
                                        </th>
                                        <th className="px-2 py-2 text-right font-semibold">
                                            Price
                                        </th>
                                        <th className="px-2 py-2 text-right font-semibold">
                                            Commission
                                        </th>
                                        <th className="px-2 py-2 text-right font-semibold">
                                            Provider Net
                                        </th>
                                        <th className="px-2 py-2 font-semibold">
                                            Payment
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {completedJobs.map((j) => (
                                        <tr
                                            key={j.order.id}
                                            className="border-b last:border-0 hover:bg-muted/40"
                                        >
                                            <td className="px-2 py-3 font-medium">
                                                {j.order.service_name}
                                            </td>
                                            <td className="px-2 py-3">
                                                {j.order.user?.full_name ?? '—'}
                                            </td>
                                            <td className="px-2 py-3">
                                                {j.order.providerUser?.full_name ?? '—'}
                                            </td>
                                            <td className="px-2 py-3 text-right tabular-nums">
                                                {fmtETB(j.job_price)}
                                            </td>
                                            <td className="px-2 py-3 text-right font-semibold text-emerald-600 tabular-nums">
                                                {fmtETB(j.commission)}
                                            </td>
                                            <td className="px-2 py-3 text-right tabular-nums">
                                                {fmtETB(j.provider_earnings)}
                                            </td>
                                            <td className="px-2 py-3">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                        j.payment_status === 'Paid'
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                                    }`}
                                                >
                                                    {j.payment_status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {completedJobs.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-8 text-center text-sm text-muted-foreground"
                                            >
                                                No completed jobs.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}