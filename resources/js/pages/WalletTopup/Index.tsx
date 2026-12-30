import React, { useEffect, useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Wallet,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Loader2,
    TrendingUp,
    Users,
    Banknote,
    Phone,
    Mail,
    ChevronDown,
    ChevronUp,
    ArrowUpDown,
    ExternalLink,
    Clock,
    FileImage,
    Sparkles,
    Receipt,
    AlertCircle,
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
    danger = false,
}: {
    title: string;
    message: string;
    confirmText?: string;
    danger?: boolean;
}) =>
    Swal.fire({
        ...swalBase,
        icon: danger ? 'warning' : 'question',
        title,
        text: message,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: 'Cancel',
        reverseButtons: true,
        focusCancel: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = danger ? '#e11d48' : '#059669';
        },
    });

const promptReason = async () => {
    const res = await Swal.fire({
        ...swalBase,
        icon: 'question',
        title: 'Reject this request?',
        input: 'textarea',
        inputPlaceholder: 'Reason (optional, max 500 chars)…',
        inputAttributes: { maxlength: '500' },
        showCancelButton: true,
        confirmButtonText: 'Yes, reject',
        cancelButtonText: 'Cancel',
        reverseButtons: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });
    return res.isConfirmed ? { confirmed: true, note: (res.value as string) ?? '' } : { confirmed: false, note: '' };
};

const handleFlash = (flash?: { success?: string; error?: string }) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface TabDef {
    key: string;
    label: string;
    count: number;
}

interface TopUpRequest {
    id: number;
    user_id: number;
    amount_etb: number;
    payment_method: string;
    method_label: string;
    transaction_reference?: string | null;
    sender_phone?: string | null;
    sender_name?: string | null;
    receipt_url?: string | null;
    status: string;
    created_at: string | null;

    provider_name?: string | null;
    provider_phone?: string | null;
    provider_email?: string | null;
    provider_slug?: string | null;

    admin_notes?: string | null;
    approved_at?: string | null;
    reviewer?: string | null;
}

interface WalletBalance {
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
    tab: string;
    tabs: TabDef[];
    summary: {
        pending_count: number;
        pending_total: number;
        recent_count: number;
        wallets_count: number;
        wallets_total: number;
        wallets_pending_withdrawals: number;
    };
    pending: TopUpRequest[];
    recent: TopUpRequest[];
    balances: WalletBalance[];
    filters: { q: string };
}

type SortKey = 'amount_desc' | 'amount_asc' | 'recent' | 'name';

/* ════════════════════════════════════════════════
 |  Formatters
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtETBExact = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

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

const fmtDateTime = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

const tabIcon = (key: string) => {
    switch (key) {
        case 'pending':  return <Clock size={14} />;
        case 'recent':   return <CheckCircle2 size={14} />;
        case 'balances': return <Wallet size={14} />;
        default:         return <Receipt size={14} />;
    }
};

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'approved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'rejected') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
};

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
                {sub && <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>}
            </CardContent>
        </Card>
    );
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function WalletTopupIndex({
    tab, tabs, summary, pending, recent, balances, filters,
}: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [busy, setBusy] = useState<number | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [sort, setSort] = useState<SortKey>('amount_desc');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        handleFlash(flash);
    }, [flash]);

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    /* ---------- Sort helpers ---------- */

    const sortRequests = (list: TopUpRequest[]) => {
        const arr = [...list];
        switch (sort) {
            case 'amount_asc':
                arr.sort((a, b) => a.amount_etb - b.amount_etb);
                break;
            case 'recent':
                arr.sort(
                    (a, b) =>
                        new Date(b.created_at ?? 0).getTime() -
                        new Date(a.created_at ?? 0).getTime(),
                );
                break;
            case 'name':
                arr.sort((a, b) =>
                    (a.provider_name ?? '').localeCompare(b.provider_name ?? ''),
                );
                break;
            default:
                arr.sort((a, b) => b.amount_etb - a.amount_etb);
        }
        return arr;
    };

    const sortedPending = useMemo(() => sortRequests(pending), [pending, sort]);
    const sortedRecent = useMemo(() => sortRequests(recent), [recent, sort]);

    const sortedBalances = useMemo(() => {
        const arr = [...balances];
        switch (sort) {
            case 'amount_asc':
                arr.sort((a, b) => a.balance_etb - b.balance_etb);
                break;
            case 'recent':
                arr.sort(
                    (a, b) =>
                        new Date(b.updated_at ?? 0).getTime() -
                        new Date(a.updated_at ?? 0).getTime(),
                );
                break;
            case 'name':
                arr.sort((a, b) =>
                    (a.provider_name ?? '').localeCompare(b.provider_name ?? ''),
                );
                break;
            default:
                arr.sort((a, b) => b.balance_etb - a.balance_etb);
        }
        return arr;
    }, [balances, sort]);

    /* ---------- Actions ---------- */

    const navigate = (nextTab: string, extra: Record<string, string | undefined> = {}) => {
        router.get(
            '/wallet-topups',
            { tab: nextTab, q: search || undefined, ...extra },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleTab = (key: string) => {
        if (key === tab) return;
        navigate(key, { q: search || undefined });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        navigate(tab, { q: search || undefined });
        setTimeout(() => setLoading(false), 400);
    };

    const handleRefresh = () => {
        setLoading(true);
        setSearch('');
        router.reload({ onFinish: () => setLoading(false) });
    };

    const handleApprove = (r: TopUpRequest) => {
        confirmAction({
            title: 'Approve this top-up?',
            message: `Credit ${fmtETB(r.amount_etb)} to ${r.provider_name ?? 'this provider'}'s wallet via ${r.method_label}. This cannot be undone.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(r.id);
            router.put(
                `/wallet-topups/${r.id}/approve`,
                {},
                { preserveScroll: true, onFinish: () => setBusy(null) },
            );
        });
    };

    const handleReject = (r: TopUpRequest) => {
        promptReason().then(({ confirmed, note }) => {
            if (!confirmed) return;
            setBusy(r.id);
            router.put(
                `/wallet-topups/${r.id}/reject`,
                { note },
                { preserveScroll: true, onFinish: () => setBusy(null) },
            );
        });
    };

    const hasAny =
        sortedPending.length > 0 || sortedRecent.length > 0 || sortedBalances.length > 0;

    return (
        <AppLayout>
            <Head title="Wallet Top-Ups" />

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
                            Wallet Top-Ups
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Manage provider wallet balances and approve deposit requests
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
                    </div>
                </div>

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Pending Requests"
                        value={summary.pending_count}
                        sub="Awaiting review"
                        icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40"
                        accent="text-amber-600"
                    />
                    <StatCard
                        label="Pending Amount"
                        value={fmtETB(summary.pending_total)}
                        sub={fmtETBExact(summary.pending_total)}
                        icon={Banknote}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40"
                        accent="text-rose-600"
                    />
                    <StatCard
                        label="Total Wallet Balance"
                        value={fmtETB(summary.wallets_total)}
                        sub={`${summary.wallets_count} provider wallets`}
                        icon={Users}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                    <StatCard
                        label="Locked for Withdrawals"
                        value={fmtETB(summary.wallets_pending_withdrawals)}
                        sub="Pending payouts"
                        icon={TrendingUp}
                        tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40"
                    />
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

                {/* Filters */}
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
                            <option value="amount_desc">Highest amount</option>
                            <option value="amount_asc">Lowest amount</option>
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

                {/* Content */}
                {!hasAny ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                <CheckCircle2 size={26} className="text-emerald-600" />
                            </div>
                            <p className="mt-4 text-base font-semibold">All caught up</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Nothing to review right now.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* PENDING TAB */}
                        {tab === 'pending' && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">
                                        Pending Top-Up Requests
                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            {sortedPending.length} awaiting review
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {sortedPending.length === 0 ? (
                                        <EmptyState message="No pending requests." />
                                    ) : (
                                        <div className="w-full overflow-x-auto">
                                            <table className="w-full min-w-[900px] text-sm">
                                                <thead className="sticky top-0 z-10 bg-card">
                                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                                        <th className="px-4 py-3 font-semibold">Provider</th>
                                                        <th className="px-4 py-3 font-semibold">Method</th>
                                                        <th className="hidden px-4 py-3 font-semibold md:table-cell">Reference</th>
                                                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                                                        <th className="hidden px-4 py-3 font-semibold sm:table-cell">Submitted</th>
                                                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {sortedPending.map((r) => (
                                                        <React.Fragment key={r.id}>
                                                            <tr className="border-b last:border-0 hover:bg-muted/40">
                                                                <td className="px-4 py-3">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-xs font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                                                            {(r.provider_name ?? '?').charAt(0).toUpperCase()}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <div className="truncate font-medium">
                                                                                {r.provider_name ?? 'Unknown'}
                                                                            </div>
                                                                            {r.provider_phone && (
                                                                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                                                                    <Phone size={10} />
                                                                                    {r.provider_phone}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-950/40 dark:text-sky-400">
                                                                        {r.method_label}
                                                                    </span>
                                                                </td>
                                                                <td className="hidden px-4 py-3 md:table-cell">
                                                                    <div className="font-mono text-xs">
                                                                        {r.transaction_reference ?? '—'}
                                                                    </div>
                                                                    {r.sender_phone && (
                                                                        <div className="text-[11px] text-muted-foreground">
                                                                            From {r.sender_phone}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-right">
                                                                    <span className="font-bold text-emerald-600 tabular-nums">
                                                                        {fmtETB(r.amount_etb)}
                                                                    </span>
                                                                </td>
                                                                <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                                                    {fmtRelative(r.created_at)}
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    <div className="flex items-center justify-end gap-1.5">
                                                                        {r.receipt_url && (
                                                                            <a
                                                                                href={r.receipt_url}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:bg-muted"
                                                                                title="View receipt"
                                                                            >
                                                                                <FileImage size={13} />
                                                                            </a>
                                                                        )}
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:bg-muted"
                                                                        >
                                                                            {expanded === r.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleReject(r)}
                                                                            disabled={busy === r.id}
                                                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                                                        >
                                                                            {busy === r.id ? (
                                                                                <Loader2 size={12} className="animate-spin" />
                                                                            ) : (
                                                                                <XCircle size={12} />
                                                                            )}
                                                                            Reject
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleApprove(r)}
                                                                            disabled={busy === r.id}
                                                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                                        >
                                                                            {busy === r.id ? (
                                                                                <Loader2 size={12} className="animate-spin" />
                                                                            ) : (
                                                                                <CheckCircle2 size={12} />
                                                                            )}
                                                                            Approve
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>

                                                            {expanded === r.id && (
                                                                <tr className="border-b bg-muted/20">
                                                                    <td colSpan={6} className="px-4 py-4">
                                                                        <div className="grid gap-4 text-sm sm:grid-cols-4">
                                                                            <div>
                                                                                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                    Request ID
                                                                                </div>
                                                                                <div className="mt-1 font-mono text-xs">#{r.id}</div>
                                                                            </div>
                                                                            <div>
                                                                                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                    Sender name
                                                                                </div>
                                                                                <div className="mt-1 text-xs">{r.sender_name ?? '—'}</div>
                                                                            </div>
                                                                            <div>
                                                                                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                    Sender phone
                                                                                </div>
                                                                                <div className="mt-1 text-xs">{r.sender_phone ?? '—'}</div>
                                                                            </div>
                                                                            <div>
                                                                                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                                    Submitted
                                                                                </div>
                                                                                <div className="mt-1 text-xs">{fmtDateTime(r.created_at)}</div>
                                                                            </div>
                                                                            {r.receipt_url && (
                                                                                <div className="sm:col-span-4">
                                                                                    <a
                                                                                        href={r.receipt_url}
                                                                                        target="_blank"
                                                                                        rel="noreferrer"
                                                                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                                                                                    >
                                                                                        <ExternalLink size={12} />
                                                                                        View uploaded receipt
                                                                                    </a>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </React.Fragment>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* RECENT TAB */}
                        {tab === 'recent' && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">
                                        Recent Decisions
                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            Last {sortedRecent.length}
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {sortedRecent.length === 0 ? (
                                        <EmptyState message="No recent activity." />
                                    ) : (
                                        <div className="w-full overflow-x-auto">
                                            <table className="w-full min-w-[900px] text-sm">
                                                <thead className="sticky top-0 z-10 bg-card">
                                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                                        <th className="px-4 py-3 font-semibold">Provider</th>
                                                        <th className="px-4 py-3 font-semibold">Method</th>
                                                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                                                        <th className="px-4 py-3 font-semibold">Status</th>
                                                        <th className="hidden px-4 py-3 font-semibold md:table-cell">Note</th>
                                                        <th className="hidden px-4 py-3 font-semibold sm:table-cell">Decided</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {sortedRecent.map((r) => (
                                                        <tr
                                                            key={r.id}
                                                            className="border-b last:border-0 hover:bg-muted/40"
                                                        >
                                                            <td className="px-4 py-3">
                                                                <div className="font-medium">
                                                                    {r.provider_name ?? 'Unknown'}
                                                                </div>
                                                                {r.provider_phone && (
                                                                    <div className="text-[11px] text-muted-foreground">
                                                                        {r.provider_phone}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-xs">
                                                                {r.method_label}
                                                            </td>
                                                            <td className="px-4 py-3 text-right tabular-nums">
                                                                {fmtETB(r.amount_etb)}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span
                                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusTone(r.status)}`}
                                                                >
                                                                    {r.status}
                                                                </span>
                                                            </td>
                                                            <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                                                                {r.admin_notes || '—'}
                                                            </td>
                                                            <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                                                {fmtRelative(r.approved_at ?? r.created_at)}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* BALANCES TAB */}
                        {tab === 'balances' && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">
                                        All Provider Wallets
                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            {sortedBalances.length} wallets
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {sortedBalances.length === 0 ? (
                                        <EmptyState message="No wallets found." />
                                    ) : (
                                        <div className="w-full overflow-x-auto">
                                            <table className="w-full min-w-[900px] text-sm">
                                                <thead className="sticky top-0 z-10 bg-card">
                                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                                        <th className="px-4 py-3 font-semibold">Provider</th>
                                                        <th className="hidden px-4 py-3 font-semibold md:table-cell">Contact</th>
                                                        <th className="px-4 py-3 text-right font-semibold">Balance</th>
                                                        <th className="px-4 py-3 text-right font-semibold">Pending Withdrawal</th>
                                                        <th className="hidden px-4 py-3 font-semibold sm:table-cell">Updated</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {sortedBalances.map((w) => {
                                                        const name = w.provider_name ?? 'Unknown';
                                                        const initial = name.charAt(0).toUpperCase() || '?';
                                                        const isNegative = w.balance_etb < 0;
                                                        return (
                                                            <tr
                                                                key={w.id}
                                                                className="border-b last:border-0 hover:bg-muted/40"
                                                            >
                                                                <td className="px-4 py-3">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-xs font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                                                            {initial}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <div className="truncate font-medium">{name}</div>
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
                                                                <td className="px-4 py-3 text-right">
                                                                    <span
                                                                        className={`font-bold tabular-nums ${
                                                                            isNegative
                                                                                ? 'text-rose-600'
                                                                                : 'text-emerald-600'
                                                                        }`}
                                                                    >
                                                                        {fmtETB(w.balance_etb)}
                                                                    </span>
                                                                    {isNegative && (
                                                                        <div className="mt-0.5 text-[10px] text-rose-500">
                                                                            Below zero
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                                                                    {fmtETB(w.pending_withdrawal_etb)}
                                                                </td>
                                                                <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                                                    {fmtRelative(w.updated_at)}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </>
                )}
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helpers
 * ════════════════════════════════════════════════ */

function EmptyState({ message }: { message: string }) {
    return (
        <div className="py-12 text-center">
            <AlertCircle size={32} className="mx-auto mb-3 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">{message}</p>
        </div>
    );
}