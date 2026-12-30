import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import {
    Download,
    Search,
    Trophy,
    Target,
    Coins,
    BarChart3,
    Users,
    ArrowUpRight,
} from 'lucide-react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

/* ════════════════════════════════════════════════
 |  SweetAlert2 — inline
 * ════════════════════════════════════════════════ */

const swalBase: SweetAlertOptions = {
    buttonsStyling: false,
    customClass: {
        popup: 'rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
        title: 'text-lg font-semibold text-slate-900 dark:text-slate-100',
        htmlContainer: 'text-sm text-slate-600 dark:text-slate-400',
        confirmButton:
            'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-semibold text-white transition-colors mx-1',
    },
};

const toastError = (message: string, title = 'Something went wrong') =>
    Swal.fire({
        ...swalBase,
        icon: 'error',
        title,
        text: message,
        confirmButtonText: 'OK',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });

const toastSuccess = (message: string, title = 'Success') =>
    Swal.fire({
        ...swalBase,
        icon: 'success',
        title,
        text: message,
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
    });

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface TopEarner {
    id?: number | string | null;
    name?: string | null;
    code?: string | null;
    jobs: number;
    earnings: number;
    growth?: number | null;
}

interface CommissionTarget {
    name: string;
    rate: number;
    earned: number;
    target: number;
}

interface BreakdownRow {
    order: { id: number | string };
    customer: string;
    provider: string;
    deal_name: string;
    deal_size: number;
    commission_rate: number;
    commission_amount: number;
    payout_date: string | null;
    status: string;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    period: string;
    from: string | null;
    to: string | null;
    search: string | null;
    totals: {
        total_earnings: number;
        deals_closed: number;
        average_commission: number;
        growth: number;
    };
    topEarners: TopEarner[];
    targets: CommissionTarget[];
    breakdown: Paginated<BreakdownRow>;
}

/* ════════════════════════════════════════════════
 |  Formatters
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtDateTime = (v: string | null | undefined) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const pct = (n: number) => `${n >= 0 ? '↑' : '↓'} ${Math.abs(n).toFixed(1)}%`;

/* ════════════════════════════════════════════════
 |  Period filter
 * ════════════════════════════════════════════════ */

const PERIODS = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'year', label: 'This Year' },
] as const;

function PeriodFilter({
    period,
    from,
    to,
    onNavigate,
}: {
    period: string;
    from: string | null;
    to: string | null;
    onNavigate: (p: string, extra?: Record<string, string>) => void;
}) {
    const [f, setF] = useState(from ?? '');
    const [t, setT] = useState(to ?? '');

    return (
        <div className="flex flex-wrap items-center gap-2">
            {PERIODS.map((p) => {
                const active = period === p.key;
                return (
                    <button
                        key={p.key}
                        type="button"
                        onClick={() => onNavigate(p.key)}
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
            <label className="inline-flex h-9 items-center gap-2 rounded-full border bg-background px-3 text-[13px]">
                <input
                    type="date"
                    value={f}
                    onChange={(e) => setF(e.target.value)}
                    className="border-0 bg-transparent text-foreground outline-none tabular-nums"
                />
            </label>
            <label className="inline-flex h-9 items-center gap-2 rounded-full border bg-background px-3 text-[13px]">
                <input
                    type="date"
                    value={t}
                    onChange={(e) => setT(e.target.value)}
                    className="border-0 bg-transparent text-foreground outline-none tabular-nums"
                />
            </label>
            <button
                type="button"
                disabled={!f || !t}
                onClick={() => onNavigate('custom', { from: f, to: t })}
                className="inline-flex h-9 items-center rounded-full bg-slate-900 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
            >
                Custom
            </button>
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Stat card
 * ════════════════════════════════════════════════ */

function StatCard({
    label,
    value,
    sub,
    icon: Icon,
    tone = 'bg-muted text-muted-foreground',
    accent = '',
}: {
    label: string;
    value: string | number;
    sub?: string;
    icon: React.ElementType;
    tone?: string;
    accent?: string;
}) {
    return (
        <Card className="transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {label}
                </CardTitle>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                    <Icon size={14} />
                </span>
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold tracking-tight tabular-nums ${accent}`}>
                    {value}
                </div>
                {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
            </CardContent>
        </Card>
    );
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function ToloRevenueIndex({
    period,
    from,
    to,
    search,
    totals,
    topEarners,
    targets,
    breakdown,
}: Props) {
    const [q, setQ] = useState(search ?? '');

    useEffect(() => {
        setQ(search ?? '');
    }, [search]);

    const navigate = (
        nextPeriod: string,
        extra: Record<string, string | undefined> = {},
    ) => {
        router.get(
            '/tolo-revenue',
            { period: nextPeriod, q: q || undefined, ...extra },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        navigate(period, { q: q || undefined });
    };

    const handleExport = () => {
        const params = new URLSearchParams({ period });
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        if (search) params.set('q', search);

        toastSuccess('Your CSV is downloading…', 'Export started');
        window.location.href = `/tolo-revenue/export?${params.toString()}`;
    };

    return (
        <AppLayout>
            <Head title="Commissions & Earnings" />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Coins className="text-emerald-600" />
                            Commissions &amp; Earnings
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Overview of provider performance and commission breakdown
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex h-10 items-center gap-2 self-start rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                        <Download size={15} />
                        Export Report
                    </button>
                </div>

                {/* Filters + search */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <PeriodFilter
                        period={period}
                        from={from}
                        to={to}
                        onNavigate={navigate}
                    />

                    <form onSubmit={handleSearch} className="relative w-full lg:max-w-xs">
                        <Search
                            size={15}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search by provider, customer, or job…"
                            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </form>
                </div>

                {/* Stat cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Total Earnings"
                        value={fmtETB(totals.total_earnings)}
                        sub="Across filtered period"
                        icon={Coins}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                    <StatCard
                        label="Deals Closed"
                        value={totals.deals_closed}
                        sub="Completed jobs"
                        icon={Trophy}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40"
                    />
                    <StatCard
                        label="Average Commission"
                        value={fmtETB(totals.average_commission)}
                        sub="Per deal"
                        icon={BarChart3}
                        tone="bg-sky-100 text-sky-600 dark:bg-sky-950/40"
                    />
                    <StatCard
                        label="Growth"
                        value={pct(totals.growth)}
                        sub="vs previous period"
                        icon={ArrowUpRight}
                        tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40"
                        accent={totals.growth >= 0 ? 'text-emerald-600' : 'text-rose-600'}
                    />
                </div>

                {/* Top earners + Earnings + Targets */}
                <div className="grid gap-4 lg:grid-cols-3">
                    {/* Top Earners */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <Trophy size={14} className="text-amber-500" />
                                Top Earners
                            </CardTitle>
                            <CardDescription>Highest earning providers</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {topEarners.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No data for this period.
                                </p>
                            ) : (
                                <ul className="space-y-3">
                                    {topEarners.slice(0, 5).map((e, i) => {
                                        const name = e.name ?? 'Unknown';
                                        const initial = name.charAt(0).toUpperCase() || '?';
                                        return (
                                            <li
                                                key={`earner-${e.id ?? name}-${i}`}
                                                className="flex items-center gap-3"
                                            >
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                    {initial}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="truncate text-sm font-semibold">
                                                        {name}
                                                    </div>
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {e.code ? `${e.code} · ` : ''}
                                                        {e.jobs} jobs
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-sm font-bold tabular-nums">
                                                        {fmtETB(e.earnings)}
                                                    </div>
                                                    {typeof e.growth === 'number' && (
                                                        <div
                                                            className={`text-[10px] font-semibold ${
                                                                e.growth >= 0
                                                                    ? 'text-emerald-600'
                                                                    : 'text-rose-600'
                                                            }`}
                                                        >
                                                            {pct(e.growth)}
                                                        </div>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </CardContent>
                    </Card>

                    {/* Earnings Overview */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <Users size={14} className="text-emerald-600" />
                                Earnings Overview
                            </CardTitle>
                            <CardDescription>Platform commission summary</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold tracking-tight text-emerald-600 tabular-nums">
                                {fmtETB(totals.total_earnings)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Total platform earnings this period
                            </p>

                            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Deals closed</span>
                                    <span className="font-semibold tabular-nums">
                                        {totals.deals_closed}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Avg commission</span>
                                    <span className="font-semibold tabular-nums">
                                        {fmtETB(totals.average_commission)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Growth</span>
                                    <span
                                        className={`font-semibold tabular-nums ${
                                            totals.growth >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                        }`}
                                    >
                                        {pct(totals.growth)}
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Commission Targets */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <Target size={14} className="text-indigo-500" />
                                Commission Targets
                            </CardTitle>
                            <CardDescription>Monthly progress</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {targets.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No targets set.
                                </p>
                            ) : (
                                <ul className="space-y-4">
                                    {targets.slice(0, 4).map((t, i) => {
                                        const progress = t.target > 0
                                            ? Math.min(100, (t.earned / t.target) * 100)
                                            : 0;
                                        return (
                                            <li key={`${t.name}-${i}`} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-semibold">
                                                        {t.name}{' '}
                                                        <span className="text-muted-foreground">
                                                            {t.rate}%
                                                        </span>
                                                    </span>
                                                    <span className="tabular-nums text-muted-foreground">
                                                        {fmtETB(t.earned)} / {fmtETB(t.target)}
                                                    </span>
                                                </div>
                                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-emerald-500 transition-all"
                                                        style={{ width: `${progress}%` }}
                                                    />
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Commission Breakdown */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">Commission Breakdown</CardTitle>
                        <CardDescription>
                            10% platform commission · {breakdown.total} rows
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="px-2 py-2 font-semibold">Customer</th>
                                        <th className="px-2 py-2 font-semibold">Service / Job</th>
                                        <th className="px-2 py-2 text-right font-semibold">Job Value</th>
                                        <th className="px-2 py-2 text-right font-semibold">Rate</th>
                                        <th className="px-2 py-2 text-right font-semibold">Commission</th>
                                        <th className="hidden px-2 py-2 font-semibold md:table-cell">
                                            Payout Date
                                        </th>
                                        <th className="px-2 py-2 font-semibold">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {breakdown.data.map((r, i) => (
                                        <tr
                                            key={`${r.order.id}-${i}`}
                                            className="border-b last:border-0 hover:bg-muted/40"
                                        >
                                            <td className="px-2 py-3">
                                                <div className="font-medium">{r.customer}</div>
                                                <div className="font-mono text-[11px] text-muted-foreground">
                                                    #ORD-{r.order.id}
                                                </div>
                                            </td>
                                            <td className="px-2 py-3">
                                                <div>{r.deal_name}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {r.provider}
                                                </div>
                                            </td>
                                            <td className="px-2 py-3 text-right tabular-nums">
                                                {fmtETB(r.deal_size)}
                                            </td>
                                            <td className="px-2 py-3 text-right tabular-nums">
                                                {r.commission_rate.toFixed(1)}%
                                            </td>
                                            <td className="px-2 py-3 text-right font-semibold text-emerald-600 tabular-nums">
                                                {fmtETB(r.commission_amount)}
                                            </td>
                                            <td className="hidden px-2 py-3 text-xs text-muted-foreground md:table-cell">
                                                {fmtDateTime(r.payout_date)}
                                            </td>
                                            <td className="px-2 py-3">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                                                        r.status.toLowerCase() === 'paid'
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                                    }`}
                                                >
                                                    {r.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {breakdown.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-10 text-center text-sm text-muted-foreground"
                                            >
                                                No commission rows in this period.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {breakdown.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {breakdown.current_page} of {breakdown.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {breakdown.links.map((link, i) => {
                                        const isPrev = link.label.includes('Previous');
                                        const isNext = link.label.includes('Next');

                                        if (link.url === null) {
                                            return (
                                                <span
                                                    key={i}
                                                    className="rounded border border-border px-3 py-1 text-xs text-muted-foreground/50"
                                                >
                                                    {isPrev ? '‹' : isNext ? '›' : link.label}
                                                </span>
                                            );
                                        }

                                        return (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() =>
                                                    router.visit(link.url!, {
                                                        preserveState: true,
                                                        preserveScroll: true,
                                                    })
                                                }
                                                className={`rounded border px-3 py-1 text-xs transition-colors ${
                                                    link.active
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                                dangerouslySetInnerHTML={{
                                                    __html: isPrev ? '‹' : isNext ? '›' : link.label,
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}