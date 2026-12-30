import React, { useEffect, useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Wallet,
    Search,
    RefreshCw,
    CheckCircle2,
    Loader2,
    TrendingUp,
    Users,
    Banknote,
    Phone,
    Mail,
    ChevronDown,
    ChevronUp,
    ArrowUpDown,
    Download,
    Sparkles,
} from 'lucide-react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Card,
    CardContent,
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
        cancelButton:
            'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 mx-1',
        actions: 'gap-2',
    },
};

const toastSuccess = (message: string, title = 'Success') =>
    Swal.fire({
        ...swalBase,
        icon: 'success',
        title,
        text: message,
        timer: 2200,
        timerProgressBar: true,
        showConfirmButton: false,
    });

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

const confirmAction = ({
    title,
    message,
    confirmText = 'Yes, continue',
}: {
    title: string;
    message: string;
    confirmText?: string;
}) =>
    Swal.fire({
        ...swalBase,
        icon: 'question',
        title,
        text: message,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: 'Cancel',
        reverseButtons: true,
        focusCancel: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#059669';
        },
    });

const handleFlash = (flash?: { success?: string; error?: string }) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface WalletRow {
    id: number;
    user_id: number;
    balance_etb: number;
    pending_withdrawal_etb: number;
    updated_at: string | null;

    provider_name?: string | null;
    provider_phone?: string | null;
    provider_email?: string | null;
    provider_slug?: string | null;
    provider_username?: string | null;
}

interface Props {
    wallets: WalletRow[];
    summary: {
        count: number;
        total_etb: number;
        average_etb: number;
    };
    filters: { q: string };
}

type SortKey = 'pending_desc' | 'pending_asc' | 'recent' | 'name';
type ViewFilter = 'all' | 'high' | 'recent';

/* ════════════════════════════════════════════════
 |  Formatters
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtETBExact = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

const fmtShortETB = (n: number) => {
    if (n >= 1_000_000) return `ETB ${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `ETB ${(n / 1_000).toFixed(1)}K`;
    return `ETB ${n.toFixed(0)}`;
};

const fmtRelative = (v: string | null) => {
    if (!v) return '—';
    const diff = Date.now() - new Date(v).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(v).toLocaleDateString();
};

const HIGH_VALUE_THRESHOLD = 5000;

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
        <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {label}
                </CardTitle>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                    <Icon size={14} />
                </span>
            </CardHeader>
            <CardContent>
                <div className={`text-3xl font-bold tracking-tight tabular-nums ${accent}`}>
                    {value}
                </div>
                {sub && <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>}
            </CardContent>
        </Card>
    );
}

/* ════════════════════════════════════════════════
 |  Skeleton row
 * ════════════════════════════════════════════════ */

function SkeletonRow() {
    return (
        <tr className="border-b">
            <td className="px-4 py-3"><div className="h-9 w-9 animate-pulse rounded-full bg-muted" /></td>
            <td className="px-4 py-3"><div className="h-4 w-32 animate-pulse rounded bg-muted" /></td>
            <td className="hidden px-4 py-3 md:table-cell"><div className="h-4 w-40 animate-pulse rounded bg-muted" /></td>
            <td className="px-4 py-3"><div className="ml-auto h-4 w-20 animate-pulse rounded bg-muted" /></td>
            <td className="px-4 py-3"><div className="ml-auto h-4 w-24 animate-pulse rounded bg-muted" /></td>
            <td className="hidden px-4 py-3 sm:table-cell"><div className="h-4 w-16 animate-pulse rounded bg-muted" /></td>
            <td className="px-4 py-3"><div className="ml-auto h-8 w-24 animate-pulse rounded bg-muted" /></td>
        </tr>
    );
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function ProviderPayoutIndex({ wallets, summary, filters }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [marking, setMarking] = useState<number | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [sort, setSort] = useState<SortKey>('pending_desc');
    const [view, setView] = useState<ViewFilter>('all');
    const [selected, setSelected] = useState<Set<number>>(new Set());

    useEffect(() => {
        handleFlash(flash);
    }, [flash]);

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    /* ---------- Derived list ---------- */

    const visible = useMemo(() => {
        let list = [...wallets];

        if (view === 'high') {
            list = list.filter((w) => w.pending_withdrawal_etb >= HIGH_VALUE_THRESHOLD);
        } else if (view === 'recent') {
            const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 7;
            list = list.filter(
                (w) => w.updated_at && new Date(w.updated_at).getTime() >= cutoff,
            );
        }

        switch (sort) {
            case 'pending_asc':
                list.sort((a, b) => a.pending_withdrawal_etb - b.pending_withdrawal_etb);
                break;
            case 'recent':
                list.sort(
                    (a, b) =>
                        new Date(b.updated_at ?? 0).getTime() -
                        new Date(a.updated_at ?? 0).getTime(),
                );
                break;
            case 'name':
                list.sort((a, b) =>
                    (a.provider_name ?? '').localeCompare(b.provider_name ?? ''),
                );
                break;
            default:
                list.sort((a, b) => b.pending_withdrawal_etb - a.pending_withdrawal_etb);
        }

        return list;
    }, [wallets, sort, view]);

    /* ---------- Selection ---------- */

    const allSelected =
        visible.length > 0 && visible.every((w) => selected.has(w.id));

    const toggleAll = () => {
        if (allSelected) setSelected(new Set());
        else setSelected(new Set(visible.map((w) => w.id)));
    };

    const toggleOne = (id: number) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelected(next);
    };

    /* ---------- Actions ---------- */

    const go = (params: Record<string, string | undefined>) => {
        router.get(
            '/provider-payouts',
            { q: search || undefined, ...params },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        go({ q: search || undefined });
        setTimeout(() => setLoading(false), 400);
    };

    const handleRefresh = () => {
        setLoading(true);
        setSearch('');
        setSelected(new Set());
        router.reload({
            onFinish: () => setLoading(false),
        });
    };

    const handleMarkPaid = (w: WalletRow) => {
        confirmAction({
            title: 'Mark withdrawal as paid?',
            message: `${w.provider_name ?? 'This provider'} will have ${fmtETB(
                w.pending_withdrawal_etb,
            )} marked as settled. This cannot be undone.`,
            confirmText: 'Yes, mark paid',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setMarking(w.id);
            router.put(
                `/provider-payouts/${w.user_id}/mark-paid`,
                {},
                {
                    preserveScroll: true,
                    onFinish: () => setMarking(null),
                },
            );
        });
    };

    const handleBulkMarkPaid = () => {
        const ids = Array.from(selected);
        if (ids.length === 0) return;
        const total = visible
            .filter((w) => selected.has(w.id))
            .reduce((sum, w) => sum + w.pending_withdrawal_etb, 0);

        confirmAction({
            title: `Mark ${ids.length} withdrawal${ids.length === 1 ? '' : 's'} as paid?`,
            message: `A total of ${fmtETB(total)} will be settled. This cannot be undone.`,
            confirmText: 'Yes, mark all paid',
        }).then((res) => {
            if (!res.isConfirmed) return;

            const rows = visible.filter((w) => selected.has(w.id));
            let i = 0;
            const next = () => {
                if (i >= rows.length) {
                    setSelected(new Set());
                    router.reload();
                    return;
                }
                const w = rows[i++];
                setMarking(w.id);
                router.put(
                    `/provider-payouts/${w.user_id}/mark-paid`,
                    {},
                    { preserveScroll: true, onFinish: next },
                );
            };
            next();
        });
    };

    const handleExport = () => {
        const rows = [
            ['Provider', 'Phone', 'Email', 'Balance (ETB)', 'Pending (ETB)', 'Updated'],
            ...visible.map((w) => [
                w.provider_name ?? '',
                w.provider_phone ?? '',
                w.provider_email ?? '',
                w.balance_etb.toFixed(2),
                w.pending_withdrawal_etb.toFixed(2),
                w.updated_at ?? '',
            ]),
        ];
        const csv = rows
            .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pending-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toastSuccess('CSV downloaded', 'Export complete');
    };

    const hasRows = visible.length > 0;
    const selectedTotal = visible
        .filter((w) => selected.has(w.id))
        .reduce((sum, w) => sum + w.pending_withdrawal_etb, 0);

    return (
        <AppLayout>
            <Head title="Provider Payouts" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <Sparkles size={11} />
                            Finance
                        </div>
                        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Wallet className="text-emerald-600" />
                            Provider Payouts
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review and settle pending withdrawals from provider wallets
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                        >
                            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            disabled={!hasRows}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Download size={14} />
                            Export CSV
                        </button>
                    </div>
                </div>

                {/* KPI cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <StatCard
                        label="Pending Withdrawals"
                        value={summary.count}
                        sub="Awaiting settlement"
                        icon={Users}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40"
                        accent="text-amber-600"
                    />
                    <StatCard
                        label="Total Pending"
                        value={fmtShortETB(summary.total_etb)}
                        sub={fmtETBExact(summary.total_etb)}
                        icon={Banknote}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40"
                        accent="text-rose-600"
                    />
                    <StatCard
                        label="Average Payout"
                        value={fmtShortETB(summary.average_etb)}
                        sub={fmtETBExact(summary.average_etb)}
                        icon={TrendingUp}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                </div>

                {/* Filters bar */}
                <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
                    <div className="inline-flex rounded-lg border bg-background p-0.5">
                        {(['all', 'high', 'recent'] as const).map((v) => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => setView(v)}
                                className={`inline-flex h-8 items-center rounded-md px-3 text-xs font-medium transition-colors ${
                                    view === v
                                        ? 'bg-emerald-600 text-white'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {v === 'all' && 'All'}
                                {v === 'high' && 'High value'}
                                {v === 'recent' && 'Recent (7d)'}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSearch} className="relative flex-1 min-w-[220px]">
                        <Search
                            size={15}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, phone, or email…"
                            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </form>

                    <div className="relative">
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value as SortKey)}
                            className="h-10 appearance-none rounded-lg border border-border bg-background pl-9 pr-8 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="pending_desc">Highest pending</option>
                            <option value="pending_asc">Lowest pending</option>
                            <option value="recent">Most recent</option>
                            <option value="name">Name (A–Z)</option>
                        </select>
                        <ArrowUpDown
                            size={13}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <ChevronDown
                            size={13}
                            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                    </div>
                </div>

                {/* Bulk action bar */}
                {selected.size > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <div className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                            {selected.size} selected · {fmtETB(selectedTotal)} total
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setSelected(new Set())}
                                className="inline-flex h-9 items-center rounded-lg border border-emerald-200 bg-white px-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                            >
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={handleBulkMarkPaid}
                                className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                <CheckCircle2 size={14} />
                                Mark {selected.size} as paid
                            </button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="text-sm">
                            Pending Withdrawals
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {summary.count} awaiting payout
                            </span>
                        </CardTitle>
                        {view !== 'all' && (
                            <span className="text-xs text-muted-foreground">
                                Showing {visible.length} of {summary.count}
                            </span>
                        )}
                    </CardHeader>
                    <CardContent>
                        {!hasRows ? (
                            <div className="py-16 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                    <CheckCircle2 size={26} className="text-emerald-600" />
                                </div>
                                <p className="mt-4 text-base font-semibold text-foreground">
                                    All caught up
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {view === 'all'
                                        ? 'No pending withdrawals right now.'
                                        : 'No withdrawals match this filter.'}
                                </p>
                                {view !== 'all' && (
                                    <button
                                        type="button"
                                        onClick={() => setView('all')}
                                        className="mt-4 inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
                                    >
                                        Show all
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="w-full overflow-x-auto">
                                <table className="w-full min-w-[900px] text-sm">
                                    <thead className="sticky top-0 z-10 bg-card">
                                        <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                            <th className="w-10 px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={allSelected}
                                                    onChange={toggleAll}
                                                    className="h-4 w-4 cursor-pointer rounded border-border accent-emerald-600"
                                                />
                                            </th>
                                            <th className="px-4 py-3 font-semibold">Provider</th>
                                            <th className="hidden px-4 py-3 font-semibold md:table-cell">Contact</th>
                                            <th className="px-4 py-3 text-right font-semibold">Balance</th>
                                            <th className="px-4 py-3 text-right font-semibold">Pending</th>
                                            <th className="hidden px-4 py-3 font-semibold sm:table-cell">Updated</th>
                                            <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? (
                                            <>
                                                <SkeletonRow />
                                                <SkeletonRow />
                                                <SkeletonRow />
                                                <SkeletonRow />
                                                <SkeletonRow />
                                            </>
                                        ) : (
                                            visible.map((w) => {
                                                const isExpanded = expanded === w.id;
                                                const isSelected = selected.has(w.id);
                                                const isHigh = w.pending_withdrawal_etb >= HIGH_VALUE_THRESHOLD;
                                                const name = w.provider_name ?? 'Unknown provider';
                                                const initial = name.charAt(0).toUpperCase() || '?';

                                                return (
                                                    <React.Fragment key={w.id}>
                                                        <tr
                                                            className={`border-b last:border-0 transition-colors hover:bg-muted/40 ${
                                                                isSelected ? 'bg-emerald-50/50 dark:bg-emerald-950/10' : ''
                                                            }`}
                                                        >
                                                            <td className="px-3 py-3">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => toggleOne(w.id)}
                                                                    className="h-4 w-4 cursor-pointer rounded border-border accent-emerald-600"
                                                                />
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-xs font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                                                        {initial}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className="truncate font-medium">
                                                                                {name}
                                                                            </div>
                                                                            {isHigh && (
                                                                                <span className="inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                                                                    High
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        {w.provider_slug && (
                                                                            <div className="truncate font-mono text-[11px] text-muted-foreground">
                                                                                {w.provider_slug}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="hidden px-4 py-3 md:table-cell">
                                                                {w.provider_phone && (
                                                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                        <Phone size={11} />
                                                                        {w.provider_phone}
                                                                    </div>
                                                                )}
                                                                {w.provider_email && (
                                                                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                        <Mail size={11} />
                                                                        {w.provider_email}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                                                                {fmtETB(w.balance_etb)}
                                                            </td>
                                                            <td className="px-4 py-3 text-right">
                                                                <span className="font-bold text-emerald-600 tabular-nums">
                                                                    {fmtETB(w.pending_withdrawal_etb)}
                                                                </span>
                                                            </td>
                                                            <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                                                {fmtRelative(w.updated_at)}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setExpanded(isExpanded ? null : w.id)
                                                                        }
                                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-muted"
                                                                        aria-label={isExpanded ? 'Collapse' : 'Expand'}
                                                                    >
                                                                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleMarkPaid(w)}
                                                                        disabled={marking === w.id}
                                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                                    >
                                                                        {marking === w.id ? (
                                                                            <Loader2 size={12} className="animate-spin" />
                                                                        ) : (
                                                                            <CheckCircle2 size={12} />
                                                                        )}
                                                                        {marking === w.id ? 'Marking…' : 'Mark paid'}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>

                                                        {isExpanded && (
                                                            <tr className="border-b bg-muted/20">
                                                                <td colSpan={7} className="px-4 py-4">
                                                                    <div className="grid gap-4 text-sm sm:grid-cols-4">
                                                                        <div>
                                                                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                Provider ID
                                                                            </div>
                                                                            <div className="mt-1 font-mono text-xs">
                                                                                #{w.user_id}
                                                                            </div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                Username
                                                                            </div>
                                                                            <div className="mt-1 text-xs">
                                                                                {w.provider_username ?? '—'}
                                                                            </div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                Wallet balance
                                                                            </div>
                                                                            <div className="mt-1 text-xs tabular-nums">
                                                                                {fmtETBExact(w.balance_etb)}
                                                                            </div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                Last updated
                                                                            </div>
                                                                            <div className="mt-1 text-xs">
                                                                                {w.updated_at
                                                                                    ? new Date(w.updated_at).toLocaleString()
                                                                                    : '—'}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </React.Fragment>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {hasRows && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
                                <span>
                                    Showing {visible.length} of {summary.count} pending
                                </span>
                                <span className="tabular-nums">
                                    Total:{' '}
                                    <span className="font-semibold text-foreground">
                                        {fmtETB(summary.total_etb)}
                                    </span>
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}