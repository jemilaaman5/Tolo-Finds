import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    CalendarClock,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
    Phone,
    Mail,
    User as UserIcon,
    CreditCard,
    Hash,
    TrendingUp,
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
    Swal.fire({ ...swalBase, icon: 'success', title, text: message, timer: 2200, timerProgressBar: true, showConfirmButton: false });

const toastError = (message: string, title = 'Something went wrong') =>
    Swal.fire({
        ...swalBase, icon: 'error', title, text: message, confirmButtonText: 'OK',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });

const confirmAction = ({
    title, message, confirmText = 'Yes, continue', danger = false,
}: { title: string; message: string; confirmText?: string; danger?: boolean }) =>
    Swal.fire({
        ...swalBase, icon: danger ? 'warning' : 'question', title, text: message,
        showCancelButton: true, confirmButtonText: confirmText, cancelButtonText: 'Cancel',
        reverseButtons: true, focusCancel: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = danger ? '#e11d48' : '#059669';
        },
    });

const promptReason = async () => {
    const res = await Swal.fire({
        ...swalBase,
        icon: 'warning',
        title: 'Reject this payment?',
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

interface Subscription {
    id: number;
    name: string | null;
    tier: string | null;
    price: number;
}

interface Payment {
    id: number;
    status: string;
    amount_etb: number;
    method: string | null;
    reference: string | null;
    note: string | null;
    created_at: string | null;
    updated_at: string | null;
    user_id?: number | null;
    user_name?: string | null;
    user_email?: string | null;
    user_phone?: string | null;
    subscription: Subscription | null;
}

interface Props {
    tab: string;
    pending: Payment[];
    recent: Payment[];
    kpi: {
        pending_count: number;
        completed_30d: number;
        failed_30d: number;
        pending_amount: number;
    };
    filters: { q: string };
}

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)}`;

const fmtETBExact = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

const fmtDateTime = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'completed') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'failed')    return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
};

const statusIcon = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'completed') return <CheckCircle2 size={11} />;
    if (k === 'failed')    return <XCircle size={11} />;
    return <Clock size={11} />;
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
 |  Main
 * ════════════════════════════════════════════════ */

export default function SubscriptionPaymentsIndex({ tab, pending, recent, kpi, filters }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [activeTab, setActiveTab] = useState(tab ?? 'pending');
    const [search, setSearch] = useState(filters.q ?? '');
    const [busy, setBusy] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/subscription-payments',
            { tab: activeTab, q: search || undefined, ...params },
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleTab = (key: string) => {
        if (key === activeTab) return;
        setActiveTab(key);
        navigate({ tab: key });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        navigate({ q: search || undefined });
        setTimeout(() => setLoading(false), 400);
    };

    const handleRefresh = () => {
        setLoading(true);
        setSearch('');
        router.reload({ onFinish: () => setLoading(false) });
    };

    const approvePayment = (p: Payment) => {
        confirmAction({
            title: 'Approve this payment?',
            message: `${p.user_name ?? 'This provider'}'s payment of ${fmtETB(p.amount_etb)} will be approved and the plan activated.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(p.id);
            router.put(`/subscription-payments/${p.id}/approve`, {}, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const rejectPayment = (p: Payment) => {
        promptReason().then(({ confirmed, note }) => {
            if (!confirmed) return;
            setBusy(p.id);
            router.put(`/subscription-payments/${p.id}/reject`, { note }, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const rows = activeTab === 'pending' ? pending : recent;

    return (
        <AppLayout>
            <Head title="Subscription Payments" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <CalendarClock className="text-emerald-600" />
                            Subscription Payments
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review and approve provider subscription payments
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                </div>

                {/* KPI */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Pending"
                        value={kpi.pending_count}
                        sub="Awaiting approval"
                        icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40"
                        accent="text-amber-600"
                    />
                    <StatCard
                        label="Pending Amount"
                        value={fmtETB(kpi.pending_amount)}
                        sub={fmtETBExact(kpi.pending_amount)}
                        icon={CreditCard}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40"
                        accent="text-rose-600"
                    />
                    <StatCard
                        label="Completed (30d)"
                        value={kpi.completed_30d}
                        sub="Successful payments"
                        icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"
                        accent="text-emerald-600"
                    />
                    <StatCard
                        label="Failed (30d)"
                        value={kpi.failed_30d}
                        sub="Rejected or failed"
                        icon={XCircle}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40"
                    />
                </div>

                {/* Tabs */}
                <div className="flex gap-1 border-b border-border">
                    <button
                        type="button"
                        onClick={() => handleTab('pending')}
                        className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                            activeTab === 'pending'
                                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Clock size={14} />
                        Pending
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            activeTab === 'pending'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : 'bg-muted text-muted-foreground'
                        }`}>{pending.length}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTab('recent')}
                        className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                            activeTab === 'recent'
                                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <TrendingUp size={14} />
                        Recent
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            activeTab === 'recent'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : 'bg-muted text-muted-foreground'
                        }`}>{recent.length}</span>
                    </button>
                </div>

                {/* Search */}
                <form onSubmit={handleSearch} className="relative">
                    <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by provider name, email, or phone…"
                        className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                </form>

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {activeTab === 'pending' ? 'Pending Payments' : 'Recent Activity'}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {rows.length} records
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[1000px] text-sm">
                                <thead className="sticky top-0 z-10 bg-card">
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="px-4 py-3 font-semibold">Provider</th>
                                        <th className="px-4 py-3 font-semibold">Plan</th>
                                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                                        <th className="px-4 py-3 font-semibold">Method / Ref</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="hidden px-4 py-3 font-semibold md:table-cell">Submitted</th>
                                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((p) => {
                                        const name = p.user_name ?? 'Unknown';
                                        const initial = name.charAt(0).toUpperCase() || '?';
                                        return (
                                            <tr key={p.id} className="border-b last:border-0 hover:bg-muted/40">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-xs font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                                            {initial}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="truncate font-medium">{name}</div>
                                                            {p.user_email && (
                                                                <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                                                    <Mail size={10} />
                                                                    {p.user_email}
                                                                </div>
                                                            )}
                                                            {p.user_phone && (
                                                                <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                                                    <Phone size={10} />
                                                                    {p.user_phone}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {p.subscription ? (
                                                        <div>
                                                            <div className="font-medium">
                                                                {p.subscription.name ?? 'Subscription'}
                                                            </div>
                                                            {p.subscription.tier && (
                                                                <div className="text-[11px] uppercase text-muted-foreground">
                                                                    {p.subscription.tier}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums">
                                                    {fmtETB(p.amount_etb)}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {p.method && (
                                                        <div className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-semibold uppercase text-muted-foreground">
                                                            <CreditCard size={10} />
                                                            {p.method}
                                                        </div>
                                                    )}
                                                    {p.reference && (
                                                        <div className="mt-1 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                                            <Hash size={10} />
                                                            {p.reference}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(p.status)}`}>
                                                        {statusIcon(p.status)}
                                                        {p.status}
                                                    </span>
                                                    {p.note && (
                                                        <div className="mt-1 max-w-[200px] truncate text-[10px] text-rose-500" title={p.note}>
                                                            {p.note}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                                                    {fmtDateTime(p.created_at)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {p.status === 'pending' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => approvePayment(p)}
                                                                    disabled={busy === p.id}
                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                                                >
                                                                    {busy === p.id
                                                                        ? <Loader2 size={12} className="animate-spin" />
                                                                        : <CheckCircle2 size={12} />}
                                                                    Approve
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => rejectPayment(p)}
                                                                    disabled={busy === p.id}
                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                                                >
                                                                    {busy === p.id
                                                                        ? <Loader2 size={12} className="animate-spin" />
                                                                        : <XCircle size={12} />}
                                                                    Reject
                                                                </button>
                                                            </>
                                                        )}
                                                        {p.status !== 'pending' && (
                                                            <span className="text-[11px] text-muted-foreground">
                                                                {p.status === 'completed' ? 'Approved' : 'Rejected'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {rows.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center">
                                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                                    <CheckCircle2 size={22} className="text-emerald-600" />
                                                </div>
                                                <p className="mt-3 text-sm font-semibold">
                                                    {activeTab === 'pending' ? 'No pending payments' : 'No recent activity'}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {activeTab === 'pending'
                                                        ? 'All caught up — nothing to review.'
                                                        : 'Payments will appear here once processed.'}
                                                </p>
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