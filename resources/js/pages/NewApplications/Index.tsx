import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    FileText, Search, RefreshCw, CheckCircle2, XCircle, Clock,
    Loader2, Mail, ChevronDown, ChevronUp,
    User as UserIcon, Star, Wallet, TrendingUp,
    Eye, X, Sparkles, ShieldCheck, MapPin,
    Briefcase, Maximize2, Minimize2,
} from 'lucide-react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Card, CardContent, CardHeader, CardTitle,
} from '@/components/ui/card';

/* ════════════════════════════════════════════════
 |  SweetAlert2 helpers
 * ════════════════════════════════════════════════ */

const swalBase: SweetAlertOptions = {
    buttonsStyling: false,
    customClass: {
        popup: 'rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
        title: 'text-lg font-semibold text-slate-900 dark:text-slate-100',
        htmlContainer: 'text-sm text-slate-600 dark:text-slate-400',
        confirmButton: 'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-semibold text-white transition-colors mx-1',
        cancelButton: 'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 mx-1',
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
        ...swalBase, icon: 'warning', title: 'Reject this document?',
        input: 'textarea', inputPlaceholder: 'Reason (5–1000 characters)…',
        inputAttributes: { maxlength: '1000' },
        showCancelButton: true, confirmButtonText: 'Yes, reject', cancelButtonText: 'Cancel',
        reverseButtons: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });
    return res.isConfirmed ? { confirmed: true, reason: (res.value as string) ?? '' } : { confirmed: false, reason: '' };
};

const handleFlash = (flash?: { success?: string; error?: string }) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface Doc {
    id: number;
    type: string;
    type_label: string;
    original_name: string | null;
    mime_type: string | null;
    is_image: boolean;
    is_pdf: boolean;
    size_bytes: number | null;
    size_human: string;
    status: string;
    notes: string | null;
    created_at: string | null;
    preview_url: string;
}

interface WalletData {
    balance_etb: number;
    pending_withdrawal_etb: number;
    total_earned_etb: number;
    total_withdrawn_etb: number;
}

interface UserRow {
    id: number;
    role: string;
    status: string;
    user_name: string | null;
    user_email: string | null;
    user_phone: string | null;
    user_avatar_emoji: string | null;
    id_number: string | null;
    city: string | null;
    sub_city: string | null;
    docs_total: number;
    docs_pending: number;
    docs_approved: number;
    docs_rejected: number;
    submitted_at: string | null;
    rating: number;
    jobs_completed: number;
    is_featured: boolean;
    is_verified_badge: boolean;
    kyc_status: string;
    wallet: WalletData;
    documents: Doc[];
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    providers: Paginated<UserRow>;
    filters: { search: string; status: string; type: string };
    types: Record<string, string>;
    statuses: string[];
    kpi: { total: number; pending: number; approved: number; rejected: number };
}

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'approved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'rejected') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
};

const statusIcon = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'approved') return <CheckCircle2 size={11} />;
    if (k === 'rejected') return <XCircle size={11} />;
    return <Clock size={11} />;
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

const fmtETB = (n: number) =>
    new Intl.NumberFormat('en-ET', { maximumFractionDigits: 2 }).format(n ?? 0);

/* ════════════════════════════════════════════════
 |  Rating stars
 * ════════════════════════════════════════════════ */

function RatingStars({ value, size = 12 }: { value: number; size?: number }) {
    const rounded = Math.round((value ?? 0) * 2) / 2;
    return (
        <span className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
                <Star
                    key={i}
                    size={size}
                    className={
                        i <= rounded
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                    }
                />
            ))}
        </span>
    );
}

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
                <div className={`text-3xl font-bold tracking-tight tabular-nums ${accent}`}>
                    {value}
                </div>
                {sub && <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>}
            </CardContent>
        </Card>
    );
}

/* ════════════════════════════════════════════════
 |  Toggle switch
 * ════════════════════════════════════════════════ */

function Toggle({
    checked, onChange, disabled, labelOn, labelOff, icon: Icon, tone = 'emerald',
}: {
    checked: boolean;
    onChange: () => void;
    disabled?: boolean;
    labelOn: string;
    labelOff: string;
    icon: React.ElementType;
    tone?: 'emerald' | 'amber' | 'blue';
}) {
    const bgColor = tone === 'emerald' ? '#059669' : tone === 'amber' ? '#d97706' : '#2563eb';

    return (
        <button
            type="button"
            onClick={onChange}
            disabled={disabled}
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                checked
                    ? 'border-transparent text-white'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted'
            }`}
            style={checked ? { backgroundColor: bgColor } : {}}
        >
            <Icon size={12} />
            {checked ? labelOn : labelOff}
            <span
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    checked ? 'bg-white/30' : 'bg-slate-300 dark:bg-slate-600'
                }`}
            >
                <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                        checked ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                />
            </span>
        </button>
    );
}

/* ════════════════════════════════════════════════
 |  Document viewer modal — no download
 * ════════════════════════════════════════════════ */

function DocViewerModal({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
    const [zoom, setZoom] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        if (doc) window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [doc, onClose]);

    // Reset zoom when a new doc opens
    useEffect(() => { setZoom(false); }, [doc?.id]);

    if (!doc) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={onClose}
        >
            <div
                className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{doc.type_label}</div>
                        <div className="truncate text-[11px] text-slate-500">
                            {doc.original_name ?? 'document'} · {doc.size_human}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {doc.is_image && (
                            <button
                                type="button"
                                onClick={() => setZoom((z) => !z)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                            >
                                {zoom ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                                {zoom ? 'Fit' : 'Zoom'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-950">
                    {doc.is_image ? (
                        <img
                            src={doc.preview_url}
                            alt={doc.type_label}
                            className={`mx-auto block ${zoom ? 'max-w-none' : 'max-h-[75vh] max-w-full object-contain'}`}
                        />
                    ) : doc.is_pdf ? (
                        <iframe
                            src={doc.preview_url}
                            className="h-[75vh] w-full"
                            title={doc.type_label}
                        />
                    ) : (
                        <div className="flex h-[50vh] flex-col items-center justify-center gap-3 text-slate-500">
                            <FileText size={48} />
                            <p className="text-sm">Preview not available for this file type.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function ProviderManagementIndex({ providers, filters, types, kpi }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? 'pending');
    const [type, setType] = useState(filters.type ?? 'all');
    const [busy, setBusy] = useState<number | null>(null);
    const [busyUser, setBusyUser] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [viewerDoc, setViewerDoc] = useState<Doc | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.search ?? ''); }, [filters.search]);
    useEffect(() => { setStatus(filters.status ?? 'pending'); }, [filters.status]);
    useEffect(() => { setType(filters.type ?? 'all'); }, [filters.type]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/provider-management',
            { search: search || undefined, status, type, ...params },
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const applySearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        navigate({ search: search || undefined });
        setTimeout(() => setLoading(false), 400);
    };

    const handleRefresh = () => {
        setLoading(true);
        setSearch('');
        router.reload({ onFinish: () => setLoading(false) });
    };

    const approveDoc = (doc: Doc, user: UserRow) => {
        confirmAction({
            title: 'Approve this document?',
            message: `${user.user_name ?? 'This provider'}'s ${doc.type_label} will be approved.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(doc.id);
            router.put(`/provider-management/documents/${doc.id}/approve`, {}, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const rejectDoc = (doc: Doc, user: UserRow) => {
        promptReason().then(({ confirmed, reason }) => {
            if (!confirmed) return;
            if (reason.trim().length < 5) {
                toastError('Please provide a reason (min 5 characters).');
                return;
            }
            setBusy(doc.id);
            router.put(`/provider-management/documents/${doc.id}/reject`, { reason }, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const toggleFeatured = (u: UserRow) => {
        setBusyUser(u.id);
        router.put(`/provider-management/users/${u.id}/toggle-featured`, {}, {
            preserveScroll: true,
            onFinish: () => setBusyUser(null),
        });
    };

    const toggleVerified = (u: UserRow) => {
        setBusyUser(u.id);
        router.put(`/provider-management/users/${u.id}/toggle-verified`, {}, {
            preserveScroll: true,
            onFinish: () => setBusyUser(null),
        });
    };

    return (
        <AppLayout>
            <Head title="Provider Management" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <UserIcon className="text-emerald-600" />
                            Provider Management
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review documents, manage featured/verified status, and view wallets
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
                    <StatCard label="Total"    value={kpi.total}    sub="All documents"       icon={FileText}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40" />
                    <StatCard label="Pending"  value={kpi.pending}  sub="Awaiting review"     icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Approved" value={kpi.approved} sub="Verified documents"  icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                    <StatCard label="Rejected" value={kpi.rejected} sub="Not accepted"        icon={XCircle}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                </div>

                {/* Filter bar */}
                <div className="space-y-3 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <form onSubmit={applySearch} className="relative flex-1 min-w-[220px]">
                            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name, email, phone, ID number…"
                                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                            />
                        </form>

                        <div className="inline-flex rounded-lg border bg-background p-0.5">
                            {(['pending', 'approved', 'rejected', 'all'] as const).map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => { setStatus(s); navigate({ status: s }); }}
                                    className={`inline-flex h-8 items-center rounded-md px-3 text-xs font-medium capitalize transition-colors ${
                                        status === s
                                            ? 'bg-emerald-600 text-white'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>

                        <select
                            value={type}
                            onChange={(e) => { setType(e.target.value); navigate({ type: e.target.value }); }}
                            className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">All types</option>
                            {Object.entries(types).map(([k, v]) => (
                                <option key={k} value={k}>{v}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {status.charAt(0).toUpperCase() + status.slice(1)} Providers
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {providers.total} total
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[1100px] text-sm">
                                <thead className="sticky top-0 z-10 bg-card">
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="w-10 px-2 py-3"></th>
                                        <th className="px-4 py-3 font-semibold">Provider</th>
                                        <th className="px-4 py-3 font-semibold">Fayda / ID</th>
                                        <th className="hidden px-4 py-3 font-semibold lg:table-cell">Rating</th>
                                        <th className="hidden px-4 py-3 font-semibold xl:table-cell">Wallet</th>
                                        <th className="px-4 py-3 font-semibold">Docs</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 font-semibold">Flags</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {providers.data.map((u) => {
                                        const isOpen = expanded === u.id;
                                        const name = u.user_name ?? 'Unknown';
                                        const initial = name.charAt(0).toUpperCase() || '?';
                                        return (
                                            <React.Fragment key={u.id}>
                                                <tr className="border-b hover:bg-muted/40">
                                                    <td className="px-2 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => setExpanded(isOpen ? null : u.id)}
                                                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted"
                                                            aria-label={isOpen ? 'Collapse' : 'Expand'}
                                                        >
                                                            {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                                        </button>
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="relative">
                                                                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 text-xs font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                                                    {u.user_avatar_emoji ?? initial}
                                                                </div>
                                                                {u.is_verified_badge && (
                                                                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white shadow ring-2 ring-white dark:ring-slate-900">
                                                                        <ShieldCheck size={9} />
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="truncate font-medium">{name}</span>
                                                                    {u.is_featured && (
                                                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                                                            <Sparkles size={8} /> Featured
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {u.user_email && (
                                                                    <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                                                        <Mail size={10} />
                                                                        {u.user_email}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-3 font-mono text-xs">
                                                        {u.id_number ?? '—'}
                                                    </td>

                                                    <td className="hidden px-4 py-3 lg:table-cell">
                                                        <div className="flex items-center gap-2">
                                                            <RatingStars value={u.rating} size={11} />
                                                            <span className="text-xs font-semibold tabular-nums">
                                                                {u.rating.toFixed(1)}
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground">
                                                                ({u.jobs_completed})
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="hidden px-4 py-3 xl:table-cell">
                                                        <div className="flex flex-col gap-0.5 text-[11px]">
                                                            <div className="flex items-center gap-1.5">
                                                                <Wallet size={10} className="text-emerald-600" />
                                                                <span className="font-semibold tabular-nums">
                                                                    {fmtETB(u.wallet.balance_etb)} ETB
                                                                </span>
                                                            </div>
                                                            {u.wallet.pending_withdrawal_etb > 0 && (
                                                                <div className="flex items-center gap-1.5 text-amber-600">
                                                                    <TrendingUp size={10} />
                                                                    <span className="tabular-nums">
                                                                        {fmtETB(u.wallet.pending_withdrawal_etb)} pending
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                                                <FileText size={10} />
                                                                {u.docs_total}
                                                            </span>
                                                            {u.docs_pending > 0 && (
                                                                <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                                                    {u.docs_pending} pending
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(u.status)}`}>
                                                            {statusIcon(u.status)}
                                                            {u.status}
                                                        </span>
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-col gap-1.5">
                                                            <Toggle
                                                                checked={u.is_featured}
                                                                onChange={() => toggleFeatured(u)}
                                                                disabled={busyUser === u.id}
                                                                labelOn="Featured"
                                                                labelOff="Feature"
                                                                icon={Sparkles}
                                                                tone="amber"
                                                            />
                                                            <Toggle
                                                                checked={u.is_verified_badge}
                                                                onChange={() => toggleVerified(u)}
                                                                disabled={busyUser === u.id}
                                                                labelOn="Verified"
                                                                labelOff="Verify"
                                                                icon={ShieldCheck}
                                                                tone="emerald"
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>

                                                {isOpen && (
                                                    <tr className="border-b bg-muted/20">
                                                        <td colSpan={8} className="px-6 py-4">
                                                            {/* Wallet panel */}
                                                            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                                                <div className="rounded-lg border bg-card p-3">
                                                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                        <Wallet size={11} /> Balance
                                                                    </div>
                                                                    <div className="mt-1 text-xl font-bold tabular-nums text-emerald-600">
                                                                        {fmtETB(u.wallet.balance_etb)} <span className="text-xs font-normal">ETB</span>
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-lg border bg-card p-3">
                                                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                        <TrendingUp size={11} /> Pending Withdrawal
                                                                    </div>
                                                                    <div className="mt-1 text-xl font-bold tabular-nums text-amber-600">
                                                                        {fmtETB(u.wallet.pending_withdrawal_etb)} <span className="text-xs font-normal">ETB</span>
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-lg border bg-card p-3">
                                                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                        <TrendingUp size={11} /> Total Earned
                                                                    </div>
                                                                    <div className="mt-1 text-xl font-bold tabular-nums">
                                                                        {fmtETB(u.wallet.total_earned_etb)} <span className="text-xs font-normal">ETB</span>
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-lg border bg-card p-3">
                                                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                        <Briefcase size={11} /> Jobs Completed
                                                                    </div>
                                                                    <div className="mt-1 text-xl font-bold tabular-nums">
                                                                        {u.jobs_completed}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Documents header */}
                                                            <div className="mb-3 flex items-center justify-between">
                                                                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                                    <FileText size={12} />
                                                                    Documents ({u.documents.length})
                                                                </div>
                                                                {u.city && (
                                                                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                        <MapPin size={10} />
                                                                        {[u.sub_city, u.city].filter(Boolean).join(', ')}
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Documents grid */}
                                                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                                                {u.documents.map((d) => (
                                                                    <div
                                                                        key={d.id}
                                                                        className="group flex flex-col overflow-hidden rounded-lg border bg-card shadow-sm"
                                                                    >
                                                                        {/* Thumbnail */}
                                                                        <div className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                                                                            {d.is_image ? (
                                                                                <img
                                                                                    src={d.preview_url}
                                                                                    alt={d.type_label}
                                                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                                                    loading="lazy"
                                                                                />
                                                                            ) : d.is_pdf ? (
                                                                                <div className="flex h-full w-full flex-col items-center justify-center text-rose-500">
                                                                                    <FileText size={44} />
                                                                                    <span className="mt-1 text-[10px] font-semibold uppercase">PDF</span>
                                                                                </div>
                                                                            ) : (
                                                                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                                                    <FileText size={44} />
                                                                                </div>
                                                                            )}

                                                                            {/* Status pill (overlay) */}
                                                                            <span className={`absolute right-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase shadow ${statusTone(d.status)}`}>
                                                                                {statusIcon(d.status)}
                                                                                {d.status}
                                                                            </span>

                                                                            {/* Hover overlay */}
                                                                            <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/40 group-hover:opacity-100">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setViewerDoc(d)}
                                                                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-slate-900 shadow hover:bg-slate-100"
                                                                                >
                                                                                    <Eye size={13} />
                                                                                    View
                                                                                </button>
                                                                            </div>
                                                                        </div>

                                                                        {/* Info + actions */}
                                                                        <div className="flex flex-1 flex-col gap-2 p-3">
                                                                            <div className="min-w-0">
                                                                                <div className="truncate text-sm font-semibold">
                                                                                    {d.type_label}
                                                                                </div>
                                                                                <div className="text-[11px] text-muted-foreground">
                                                                                    {d.size_human} · {d.created_at ? fmtRelative(d.created_at) : '—'}
                                                                                </div>
                                                                            </div>

                                                                            {d.notes && d.status === 'rejected' && (
                                                                                <div className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                                                                    {d.notes}
                                                                                </div>
                                                                            )}

                                                                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setViewerDoc(d)}
                                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted"
                                                                                >
                                                                                    <Eye size={12} />
                                                                                    View
                                                                                </button>

                                                                                {d.status === 'pending' && (
                                                                                    <>
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => approveDoc(d, u)}
                                                                                            disabled={busy === d.id}
                                                                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                                                                        >
                                                                                            {busy === d.id
                                                                                                ? <Loader2 size={12} className="animate-spin" />
                                                                                                : <CheckCircle2 size={12} />}
                                                                                            Approve
                                                                                        </button>
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => rejectDoc(d, u)}
                                                                                            disabled={busy === d.id}
                                                                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                                                                        >
                                                                                            {busy === d.id
                                                                                                ? <Loader2 size={12} className="animate-spin" />
                                                                                                : <XCircle size={12} />}
                                                                                            Reject
                                                                                        </button>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}

                                    {providers.data.length === 0 && (
                                        <tr>
                                            <td colSpan={8} className="py-12 text-center">
                                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                                    <CheckCircle2 size={22} className="text-emerald-600" />
                                                </div>
                                                <p className="mt-3 text-sm font-semibold">No providers here</p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Nothing to review in this category.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {providers.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {providers.current_page} of {providers.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {providers.links.map((link, i) => {
                                        const isPrev = link.label.includes('Previous');
                                        const isNext = link.label.includes('Next');
                                        if (link.url === null) {
                                            return (
                                                <span key={i} className="rounded border border-border px-3 py-1 text-xs text-muted-foreground/50">
                                                    {isPrev ? '‹' : isNext ? '›' : link.label}
                                                </span>
                                            );
                                        }
                                        return (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => router.visit(link.url!, { preserveState: true, preserveScroll: true })}
                                                className={`rounded border px-3 py-1 text-xs transition-colors ${
                                                    link.active
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: isPrev ? '‹' : isNext ? '›' : link.label }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Document viewer modal */}
            <DocViewerModal doc={viewerDoc} onClose={() => setViewerDoc(null)} />
        </AppLayout>
    );
}