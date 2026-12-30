import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Receipt,
    Search,
    RefreshCw,
    Download,
    ArrowUpDown,
    ChevronDown,
    Filter,
    TrendingUp,
    TrendingDown,
    Wallet,
    Award,
    Loader2,
    ArrowUp,
    ArrowDown,
    SlidersHorizontal,
    X,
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
        actions: 'gap-2',
    },
};

const toastSuccess = (message: string, title = 'Success') =>
    Swal.fire({ ...swalBase, icon: 'success', title, text: message, timer: 2200, timerProgressBar: true, showConfirmButton: false });

const toastError = (message: string, title = 'Something went wrong') =>
    Swal.fire({
        ...swalBase, icon: 'error', title, text: message, confirmButtonText: 'OK',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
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

interface TabDef { key: string; label: string; count: number }

interface Row {
    id: number;
    kind: 'wallet' | 'loyalty';
    created_at: string | null;
    type: string;
    role: string | null;
    amount: number;
    direction: 'credit' | 'debit';
    reference: string | null;
    note: string | null;
    user_id: number | null;
    user_name?: string | null;
    user_email?: string | null;
    user_phone?: string | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    tab: string;
    tabs: TabDef[];
    stats: { count: number; credits_etb: number; debits_etb: number; net_etb: number };
    rows: Paginated<Row>;
    types: string[];
    roles: string[];
    filters: {
        q: string;
        type: string | null;
        role: string | null;
        dir: string | null;
        from: string | null;
        to: string | null;
        sort: string;
        order: string;
        per_page: number;
    };
}

/* ════════════════════════════════════════════════
 |  Formatters
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtETBExact = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

const fmtPts = (n: number) =>
    `${n >= 0 ? '+' : ''}${new Intl.NumberFormat('en-US').format(n)} pts`;

const fmtDateTime = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

/* ════════════════════════════════════════════════
 |  Stat card
 * ════════════════════════════════════════════════ */

function StatCard({
    label, value, sub, icon: Icon,
    tone = 'bg-muted text-muted-foreground', accent = '',
}: {
    label: string; value: string | number; sub?: string;
    icon: React.ElementType; tone?: string; accent?: string;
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
 |  Active filter chip
 * ════════════════════════════════════════════════ */

function ActiveChip({ label, onClear }: { label: string; onClear: () => void }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            {label}
            <button
                type="button"
                onClick={onClear}
                className="rounded-full p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
            >
                <X size={10} />
            </button>
        </span>
    );
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function TransactionsIndex({ tab, tabs, stats, rows, types, roles, filters }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [type, setType] = useState(filters.type ?? '');
    const [role, setRole] = useState(filters.role ?? '');
    const [dir, setDir] = useState(filters.dir ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const [sort, setSort] = useState(filters.sort);
    const [order, setOrder] = useState(filters.order);
    const [perPage, setPerPage] = useState(filters.per_page);
    const [showFilters, setShowFilters] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);
    useEffect(() => { setType(filters.type ?? ''); }, [filters.type]);
    useEffect(() => { setRole(filters.role ?? ''); }, [filters.role]);
    useEffect(() => { setDir(filters.dir ?? ''); }, [filters.dir]);
    useEffect(() => { setFrom(filters.from ?? ''); }, [filters.from]);
    useEffect(() => { setTo(filters.to ?? ''); }, [filters.to]);
    useEffect(() => { setSort(filters.sort); setOrder(filters.order); }, [filters.sort, filters.order]);
    useEffect(() => { setPerPage(filters.per_page); }, [filters.per_page]);

    const navigate = (params: Record<string, string | number | undefined>) => {
        const query: Record<string, string | number | undefined> = {
            tab,
            q: search || undefined,
            type: type || undefined,
            role: role || undefined,
            dir: dir || undefined,
            from: from || undefined,
            to: to || undefined,
            sort,
            order,
            per_page: perPage,
            ...params,
        };
        router.get('/transactions', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const applyFilters = () => {
        setLoading(true);
        navigate({ page: 1 });
        setTimeout(() => setLoading(false), 400);
    };

    const resetAll = () => {
        setSearch(''); setType(''); setRole(''); setDir('');
        setFrom(''); setTo(''); setSort('created_at'); setOrder('desc'); setPerPage(25);
        router.get('/transactions', { tab }, {
            preserveState: true, preserveScroll: true, replace: true,
        });
    };

    const handleTab = (key: string) => {
        if (key === tab) return;
        router.get('/transactions', { tab: key }, {
            preserveState: true, preserveScroll: true, replace: true,
        });
    };

    const toggleSort = (column: string) => {
        const nextOrder = sort === column && order === 'desc' ? 'asc' : 'desc';
        setSort(column);
        setOrder(nextOrder);
        navigate({ sort: column, order: nextOrder, page: 1 });
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        params.set('tab', tab);
        if (search) params.set('q', search);
        if (type)   params.set('type', type);
        if (role)   params.set('role', role);
        if (dir)    params.set('dir', dir);
        if (from)   params.set('from', from);
        if (to)     params.set('to', to);
        params.set('sort', sort);
        params.set('order', order);

        toastSuccess('Your CSV is downloading…', 'Export started');
        window.location.href = `/transactions/export?${params.toString()}`;
    };

    const activeFilters: { label: string; onClear: () => void }[] = [];
    if (type) activeFilters.push({ label: `Type: ${type}`, onClear: () => { setType(''); navigate({ type: undefined, page: 1 }); } });
    if (role) activeFilters.push({ label: `Role: ${role}`, onClear: () => { setRole(''); navigate({ role: undefined, page: 1 }); } });
    if (dir)  activeFilters.push({ label: `Direction: ${dir}`, onClear: () => { setDir(''); navigate({ dir: undefined, page: 1 }); } });
    if (from) activeFilters.push({ label: `From: ${from}`, onClear: () => { setFrom(''); navigate({ from: undefined, page: 1 }); } });
    if (to)   activeFilters.push({ label: `To: ${to}`, onClear: () => { setTo(''); navigate({ to: undefined, page: 1 }); } });

    const isWallet = tab === 'wallet';
    const symbol = isWallet ? '' : ' pts';

    return (
        <AppLayout>
            <Head title="Transactions" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <Receipt size={11} />
                            Ledger
                        </div>
                        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Receipt className="text-emerald-600" />
                            Transactions
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Audit every wallet movement and loyalty point event
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => { setLoading(true); router.reload({ onFinish: () => setLoading(false) }); }}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                        >
                            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                            <Download size={14} />
                            Export CSV
                        </button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Transactions"
                        value={stats.count}
                        sub="Matching current filters"
                        icon={Receipt}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40"
                    />
                    <StatCard
                        label={isWallet ? 'Total Credits' : 'Points Earned'}
                        value={isWallet ? fmtETB(stats.credits_etb) : `+${stats.credits_etb} pts`}
                        sub={isWallet ? fmtETBExact(stats.credits_etb) : 'Positive entries'}
                        icon={TrendingUp}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                    <StatCard
                        label={isWallet ? 'Total Debits' : 'Points Spent'}
                        value={isWallet ? fmtETB(stats.debits_etb) : `-${stats.debits_etb} pts`}
                        sub={isWallet ? fmtETBExact(stats.debits_etb) : 'Negative entries'}
                        icon={TrendingDown}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40"
                        accent="text-rose-600"
                    />
                    <StatCard
                        label={isWallet ? 'Net Flow' : 'Net Points'}
                        value={isWallet ? fmtETB(stats.net_etb) : `${stats.net_etb >= 0 ? '+' : ''}${stats.net_etb} pts`}
                        sub="Credits − debits"
                        icon={ArrowUpDown}
                        tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40"
                        accent={stats.net_etb >= 0 ? 'text-emerald-600' : 'text-rose-600'}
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
                                {t.key === 'wallet' ? <Wallet size={14} /> : <Award size={14} />}
                                {t.label}
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    active
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                        : 'bg-muted text-muted-foreground'
                                }`}>{t.count}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Filter bar */}
                <div className="space-y-3 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <form
                            onSubmit={(e) => { e.preventDefault(); applyFilters(); }}
                            className="relative flex-1 min-w-[220px]"
                        >
                            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by user, reference, or note…"
                                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </form>

                        <button
                            type="button"
                            onClick={() => setShowFilters((v) => !v)}
                            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors ${
                                showFilters
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                    : 'border-border bg-background hover:bg-muted'
                            }`}
                        >
                            <SlidersHorizontal size={14} />
                            Filters
                            {activeFilters.length > 0 && (
                                <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
                                    {activeFilters.length}
                                </span>
                            )}
                        </button>

                        <select
                            value={perPage}
                            onChange={(e) => {
                                const v = Number(e.target.value);
                                setPerPage(v);
                                navigate({ per_page: v, page: 1 });
                            }}
                            className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value={10}>10 / page</option>
                            <option value={25}>25 / page</option>
                            <option value={50}>50 / page</option>
                            <option value={100}>100 / page</option>
                        </select>

                        {activeFilters.length > 0 && (
                            <button
                                type="button"
                                onClick={resetAll}
                                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                            >
                                <X size={12} />
                                Reset
                            </button>
                        )}
                    </div>

                    {/* Advanced filters */}
                    {showFilters && (
                        <div className="grid gap-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    {isWallet ? 'Type' : 'Action'}
                                </label>
                                <select
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                >
                                    <option value="">All</option>
                                    {types.map((t) => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    Role
                                </label>
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                >
                                    <option value="">All roles</option>
                                    {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    Direction
                                </label>
                                <select
                                    value={dir}
                                    onChange={(e) => setDir(e.target.value)}
                                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                >
                                    <option value="">All</option>
                                    <option value="credit">Credits only</option>
                                    <option value="debit">Debits only</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        From
                                    </label>
                                    <input
                                        type="date"
                                        value={from}
                                        onChange={(e) => setFrom(e.target.value)}
                                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        To
                                    </label>
                                    <input
                                        type="date"
                                        value={to}
                                        onChange={(e) => setTo(e.target.value)}
                                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                </div>
                            </div>

                            <div className="flex items-end sm:col-span-2 lg:col-span-4">
                                <button
                                    type="button"
                                    onClick={applyFilters}
                                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                                >
                                    <Filter size={14} />
                                    Apply filters
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Active chips */}
                    {activeFilters.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 border-t pt-3">
                            {activeFilters.map((f, i) => (
                                <ActiveChip key={i} label={f.label} onClear={f.onClear} />
                            ))}
                        </div>
                    )}
                </div>

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {tabs.find((t) => t.key === tab)?.label}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {rows.total} rows
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[1000px] text-sm">
                                <thead className="sticky top-0 z-10 bg-card">
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <SortHeader
                                            label="Date"
                                            column="created_at"
                                            sort={sort}
                                            order={order}
                                            onSort={toggleSort}
                                        />
                                        <th className="px-4 py-3 font-semibold">User</th>
                                        <SortHeader
                                            label={isWallet ? 'Type' : 'Action'}
                                            column="type"
                                            sort={sort}
                                            order={order}
                                            onSort={toggleSort}
                                        />
                                        <th className="px-4 py-3 font-semibold">Role</th>
                                        <SortHeader
                                            label="Amount"
                                            column={isWallet ? 'amount_etb' : 'points'}
                                            sort={sort}
                                            order={order}
                                            onSort={toggleSort}
                                            align="right"
                                        />
                                        <th className="px-4 py-3 font-semibold">Reference</th>
                                        <th className="px-4 py-3 font-semibold">Note</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.data.map((r) => (
                                        <tr key={`${r.kind}-${r.id}`} className="border-b last:border-0 hover:bg-muted/40">
                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                {fmtDateTime(r.created_at)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-medium">
                                                    {r.user_name ?? `User #${r.user_id}`}
                                                </div>
                                                {r.user_email && (
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {r.user_email}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                                                    {r.type}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                                                {r.role ?? '—'}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <span
                                                    className={`font-bold tabular-nums ${
                                                        r.direction === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                                                    }`}
                                                >
                                                    {r.direction === 'credit' ? '+' : ''}
                                                    {isWallet
                                                        ? new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r.amount)
                                                        : new Intl.NumberFormat('en-US').format(r.amount)}
                                                    {symbol}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                {r.reference ?? '—'}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                <div className="max-w-[260px] truncate" title={r.note ?? ''}>
                                                    {r.note ?? '—'}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {rows.data.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center">
                                                <Receipt size={28} className="mx-auto mb-2 text-muted-foreground/50" />
                                                <p className="text-sm font-semibold">No transactions found</p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Try adjusting your filters.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Advanced Pagination */}
                        {rows.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
                                <div>
                                    Showing <strong className="text-foreground">{rows.from}</strong>–
                                    <strong className="text-foreground">{rows.to}</strong> of{' '}
                                    <strong className="text-foreground">{rows.total}</strong>
                                </div>

                                <div className="flex flex-wrap items-center gap-1">
                                    {/* First */}
                                    <PaginationBtn
                                        disabled={rows.current_page === 1}
                                        onClick={() =>
                                            router.visit(
                                                pageUrl(1, rows.links, filters) ?? '/transactions',
                                                { preserveState: true, preserveScroll: true },
                                            )
                                        }
                                        label="«"
                                    />

                                    {/* Prev */}
                                    <PaginationBtn
                                        disabled={rows.current_page === 1}
                                        onClick={() =>
                                            router.visit(
                                                pageUrl(rows.current_page - 1, rows.links, filters) ?? '/transactions',
                                                { preserveState: true, preserveScroll: true },
                                            )
                                        }
                                        label="‹"
                                    />

                                    {/* Window */}
                                    {windowPages(rows.current_page, rows.last_page).map((p, i) =>
                                        p === '...' ? (
                                            <span key={`gap-${i}`} className="px-2 text-muted-foreground">…</span>
                                        ) : (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() =>
                                                    router.visit(
                                                        pageUrl(Number(p), rows.links, filters) ?? '/transactions',
                                                        { preserveState: true, preserveScroll: true },
                                                    )
                                                }
                                                className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border text-xs font-medium transition-colors ${
                                                    Number(p) === rows.current_page
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                            >
                                                {p}
                                            </button>
                                        ),
                                    )}

                                    {/* Next */}
                                    <PaginationBtn
                                        disabled={rows.current_page === rows.last_page}
                                        onClick={() =>
                                            router.visit(
                                                pageUrl(rows.current_page + 1, rows.links, filters) ?? '/transactions',
                                                { preserveState: true, preserveScroll: true },
                                            )
                                        }
                                        label="›"
                                    />

                                    {/* Last */}
                                    <PaginationBtn
                                        disabled={rows.current_page === rows.last_page}
                                        onClick={() =>
                                            router.visit(
                                                pageUrl(rows.last_page, rows.links, filters) ?? '/transactions',
                                                { preserveState: true, preserveScroll: true },
                                            )
                                        }
                                        label="»"
                                    />
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helpers
 * ════════════════════════════════════════════════ */

function SortHeader({
    label, column, sort, order, onSort, align = 'left',
}: {
    label: string;
    column: string;
    sort: string;
    order: string;
    onSort: (c: string) => void;
    align?: 'left' | 'right';
}) {
    const active = sort === column;
    return (
        <th className={`px-4 py-3 font-semibold ${align === 'right' ? 'text-right' : ''}`}>
            <button
                type="button"
                onClick={() => onSort(column)}
                className={`inline-flex items-center gap-1 transition-colors ${
                    active ? 'text-emerald-700 dark:text-emerald-400' : 'hover:text-foreground'
                }`}
            >
                {label}
                {active ? (
                    order === 'desc' ? <ArrowDown size={11} /> : <ArrowUp size={11} />
                ) : (
                    <ArrowUpDown size={11} className="opacity-40" />
                )}
            </button>
        </th>
    );
}

function PaginationBtn({ disabled, onClick, label }: { disabled: boolean; onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border border-border bg-background text-xs transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
            {label}
        </button>
    );
}

/**
 * Compute a Laravel-style page-URL using the paginator's existing links
 * so all query params are preserved.
 */
function pageUrl(page: number, links: { url: string | null; label: string }[], filters: any): string | null {
    // Find the link with the matching page number in its label
    const match = links.find((l) => l.label.trim() === String(page));
    if (match?.url) return match.url;

    // Fallback: construct manually
    const params = new URLSearchParams();
    params.set('tab', filters.tab ?? 'wallet');
    if (filters.q)        params.set('q', filters.q);
    if (filters.type)     params.set('type', filters.type);
    if (filters.role)     params.set('role', filters.role);
    if (filters.dir)      params.set('dir', filters.dir);
    if (filters.from)     params.set('from', filters.from);
    if (filters.to)       params.set('to', filters.to);
    if (filters.sort)     params.set('sort', filters.sort);
    if (filters.order)    params.set('order', filters.order);
    if (filters.per_page) params.set('per_page', filters.per_page);
    params.set('page', String(page));

    return `/transactions?${params.toString()}`;
}

/**
 * Return a compact pagination window like:
 *   [1, '...', 4, 5, 6, '...', 20]
 */
function windowPages(current: number, total: number, radius = 1): (number | string)[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [1];
    const start = Math.max(2, current - radius);
    const end = Math.min(total - 1, current + radius);

    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 1) pages.push('...');
    pages.push(total);

    return pages;
}