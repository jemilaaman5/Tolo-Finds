import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
    Briefcase,
    Search,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Clock,
    RefreshCw,
    Eye,
    Wallet,
    CreditCard,
    TrendingUp,
} from 'lucide-react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

/* ---------- Types ---------- */

interface Tab {
    key: string;
    label: string;
    count: number;
}

interface JobRow {
    id: number;
    service_name: string;
    status: string;
    price_etb: number;
    top_up_paid: boolean;
    created_at: string | null;
    updated_at: string | null;
    customer_name?: string | null;
    customer_phone?: string | null;
    provider_name?: string | null;
    provider_phone?: string | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Stats {
    total: number;
    paid: number;
    unpaid: number;
    total_value: number;
}

interface Props {
    tab: string;
    tabs: Tab[];
    stats: Stats;
    jobs: Paginated<JobRow>;
    filters: { q: string };
}

/* ---------- Helpers ---------- */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtShortETB = (n: number) => {
    if (n >= 1_000_000) return `ETB ${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `ETB ${(n / 1_000).toFixed(1)}K`;
    return `ETB ${n.toFixed(0)}`;
};

const statusTone = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'completed') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (['cancelled', 'no_response', 'refunded'].includes(s)) return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (['pending', 'assigned'].includes(s)) return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    if (['in_progress', 'on_way', 'arrived'].includes(s)) return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    return 'bg-muted text-muted-foreground';
};

const tabIcon = (key: string) => {
    switch (key) {
        case 'active':    return <Clock size={14} />;
        case 'completed': return <CheckCircle2 size={14} />;
        case 'cancelled': return <XCircle size={14} />;
        case 'disputed':  return <AlertTriangle size={14} />;
        default:          return <Briefcase size={14} />;
    }
};

/* ---------- Small components ---------- */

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

/* ---------- Main ---------- */

export default function AllJobsIndex({ tab, tabs, stats, jobs, filters }: Props) {
    const [search, setSearch] = useState(filters.q ?? '');

    const go = (params: Record<string, string | number | undefined>) => {
        router.get('/all-jobs', { tab, ...params }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleTab = (key: string) => {
        if (key === tab) return;
        go({ tab: key, q: search || undefined });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        go({ tab, q: search || undefined });
    };

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    const activeTab = tabs.find((t) => t.key === tab);

    return (
        <AppLayout>
            <Head title="All Jobs" />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <Briefcase className="text-emerald-600" />
                        All Jobs
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Browse and manage every service order on the platform.
                    </p>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 overflow-x-auto border-b border-border">
                    {tabs.map((t) => {
                        const active = t.key === tab;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => handleTab(t.key)}
                                className={`inline-flex flex-shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                                    active
                                        ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tabIcon(t.key)}
                                {t.label}
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        active
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                            : 'bg-muted text-muted-foreground'
                                    }`}
                                >
                                    {t.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Stat cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label={`${activeTab?.label ?? 'Jobs'} Total`}
                        value={stats.total}
                        sub="In current tab"
                        icon={Briefcase}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40"
                    />
                    <StatCard
                        label="Paid"
                        value={stats.paid}
                        sub="Payment received"
                        icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                    <StatCard
                        label="Unpaid"
                        value={stats.unpaid}
                        sub="Awaiting payment"
                        icon={CreditCard}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40"
                        accent="text-amber-600"
                    />
                <StatCard
    label="Total Value"
    value={fmtETB(stats.total_value)}
    sub={`${stats.total} jobs`}
    icon={TrendingUp}
    tone="bg-sky-100 text-sky-600 dark:bg-sky-950/40"
/>
                </div>

                {/* Search */}
                <div className="flex flex-wrap items-center gap-3">
                    <form onSubmit={handleSearch} className="relative flex-1 min-w-[240px]">
                        <Search
                            size={15}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by ID, service, or provider…"
                            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </form>
                    <button
                        type="button"
                        onClick={() => go({ tab, q: undefined })}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                    >
                        <RefreshCw size={14} />
                        Reset
                    </button>
                </div>

                {/* Jobs table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {activeTab?.label}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {jobs.total} total
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="px-2 py-2 font-semibold">#</th>
                                        <th className="px-2 py-2 font-semibold">Service</th>
                                        <th className="hidden px-2 py-2 font-semibold md:table-cell">Customer</th>
                                        <th className="hidden px-2 py-2 font-semibold lg:table-cell">Provider</th>
                                        <th className="px-2 py-2 text-right font-semibold">Price</th>
                                        <th className="hidden px-2 py-2 font-semibold sm:table-cell">Payment</th>
                                        <th className="px-2 py-2 font-semibold">Status</th>
                                        <th className="hidden px-2 py-2 font-semibold md:table-cell">Created</th>
                                        <th className="px-2 py-2 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobs.data.map((j) => (
                                        <tr
                                            key={j.id}
                                            className="border-b last:border-0 hover:bg-muted/40"
                                        >
                                            <td className="px-2 py-3 font-mono text-xs text-muted-foreground">
                                                #{j.id}
                                            </td>
                                            <td className="px-2 py-3 font-medium">
                                                {j.service_name}
                                            </td>
                                            <td className="hidden px-2 py-3 md:table-cell">
                                                <div>{j.customer_name ?? '—'}</div>
                                                {j.customer_phone && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {j.customer_phone}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="hidden px-2 py-3 lg:table-cell">
                                                <div>{j.provider_name ?? '—'}</div>
                                                {j.provider_phone && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {j.provider_phone}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-2 py-3 text-right tabular-nums">
                                                {fmtETB(j.price_etb)}
                                            </td>
                                            <td className="hidden px-2 py-3 sm:table-cell">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                        j.top_up_paid
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                                    }`}
                                                >
                                                    {j.top_up_paid ? 'Paid' : 'Unpaid'}
                                                </span>
                                            </td>
                                            <td className="px-2 py-3">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusTone(j.status)}`}
                                                >
                                                    {j.status.replace(/_/g, ' ')}
                                                </span>
                                            </td>
                                            <td className="hidden px-2 py-3 text-xs text-muted-foreground md:table-cell">
                                                {j.created_at
                                                    ? new Date(j.created_at).toLocaleDateString()
                                                    : '—'}
                                            </td>
                                            <td className="px-2 py-3 text-right">
                                                <Link
                                                    href={`/all-jobs/${j.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                                                >
                                                    <Eye size={12} />
                                                    View
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {jobs.data.length === 0 && (
                                        <tr>
                                            <td colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                                                No jobs in this tab.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {jobs.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {jobs.current_page} of {jobs.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {jobs.links.map((link, i) => {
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