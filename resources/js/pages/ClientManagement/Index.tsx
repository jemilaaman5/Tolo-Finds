import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    FileText, Search, RefreshCw, CheckCircle2, XCircle, Clock,
    Loader2, Mail, ChevronDown, ChevronUp,
    User as UserIcon, Star, Wallet, TrendingUp,
    Eye, X, ShieldCheck, Building2, Phone, MapPin,
    Briefcase, Maximize2, Minimize2, ExternalLink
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
        ...swalBase, icon: 'warning', title: 'Reject this?',
        input: 'textarea', inputPlaceholder: 'Reason (5–500 characters)…',
        inputAttributes: { maxlength: '500' },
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
    full_name: string | null;
    date_of_birth: string | null;
    id_number: string | null;
    id_expiry_date: string | null;
    created_at: string | null;
    reviewed_at: string | null;
    preview_url: string;
}

interface WalletData {
    balance_etb: number;
    total_spent: number;
    total_topup: number;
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
    is_verified_badge: boolean;
    kyc_status: string;
    wallet: WalletData;
    documents: Doc[];
}

interface CorporateRow {
    id: number;
    user_id: number;
    company_name: string;
    legal_name: string | null;
    tin_number: string | null;
    business_license_no: string | null;
    industry: string | null;
    company_size: string | null;
    established_year: number | null;
    website: string | null;
    contact_name: string;
    contact_title: string | null;
    contact_email: string;
    contact_phone: string;
    contact_alt_phone: string | null;
    address_line: string | null;
    city: string | null;
    sub_city: string | null;
    woreda: string | null;
    country: string | null;
    billing_email: string | null;
    billing_phone: string | null;
    preferred_payment: string | null;
    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
    has_license_doc: boolean;
    has_tin_doc: boolean;
    logo_url: string | null;
    license_doc_url: string | null;
    tin_doc_url: string | null;
    status: string;
    rejection_reason: string | null;
    admin_notes: string | null;
    reviewer: { id: number; name: string } | null;
    submitted_at: string | null;
    approved_at: string | null;
    rejected_at: string | null;
    created_at: string | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    tab: string;
    clients: Paginated<UserRow>;
    corporateClients: Paginated<CorporateRow>;
    filters: { search: string; status: string; type: string };
    types: Record<string, string>;
    statuses: string[];
    kpi: { total: number; pending: number; approved: number; rejected: number };
    corporateKpi: { total: number; pending: number; approved: number; rejected: number };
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
 |  Document viewer modal
 * ════════════════════════════════════════════════ */

function DocViewerModal({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
    const [zoom, setZoom] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        if (doc) window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [doc, onClose]);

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

export default function ClientManagementIndex({ tab, clients, corporateClients, filters, types, kpi, corporateKpi }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [activeTab, setActiveTab] = useState(tab ?? 'individual');
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? 'pending');
    const [type, setType] = useState(filters.type ?? 'all');
    
    const [busy, setBusy] = useState<number | null>(null);
    const [busyUser, setBusyUser] = useState<number | null>(null);
    const [busyCorp, setBusyCorp] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [viewerDoc, setViewerDoc] = useState<Doc | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.search ?? ''); }, [filters.search]);
    useEffect(() => { setStatus(filters.status ?? 'pending'); }, [filters.status]);
    useEffect(() => { setType(filters.type ?? 'all'); }, [filters.type]);
    useEffect(() => { setActiveTab(tab ?? 'individual'); }, [tab]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/client-management',
            { tab: activeTab, search: search || undefined, status, type, ...params },
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleTabChange = (newTab: string) => {
        if (newTab === activeTab) return;
        setActiveTab(newTab);
        setExpanded(null);
        router.get('/client-management', 
            { tab: newTab, status, search: search || undefined },
            { preserveState: true, preserveScroll: true, replace: true }
        );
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

    /* --- Individual Actions --- */
    const approveDoc = (doc: Doc, user: UserRow) => {
        confirmAction({
            title: 'Approve this document?',
            message: `${user.user_name ?? 'This customer'}'s ${doc.type_label} will be approved.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(doc.id);
            router.put(`/client-management/documents/${doc.id}/approve`, {}, {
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
            router.put(`/client-management/documents/${doc.id}/reject`, { reason }, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const toggleVerified = (u: UserRow) => {
        setBusyUser(u.id);
        router.put(`/client-management/users/${u.id}/toggle-verified`, {}, {
            preserveScroll: true,
            onFinish: () => setBusyUser(null),
        });
    };

    /* --- Corporate Actions --- */
    const approveCorporate = (c: CorporateRow) => {
        confirmAction({
            title: 'Approve Corporate Client?',
            message: `${c.company_name} will be granted corporate access.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusyCorp(c.id);
            router.put(`/client-management/corporate/${c.id}/approve`, {}, {
                preserveScroll: true,
                onFinish: () => setBusyCorp(null),
            });
        });
    };

    const rejectCorporate = (c: CorporateRow) => {
        promptReason().then(({ confirmed, reason }) => {
            if (!confirmed) return;
            if (reason.trim().length < 5) {
                toastError('Please provide a reason (min 5 characters).');
                return;
            }
            setBusyCorp(c.id);
            router.put(`/client-management/corporate/${c.id}/reject`, { reason }, {
                preserveScroll: true,
                onFinish: () => setBusyCorp(null),
            });
        });
    };

    return (
        <AppLayout>
            <Head title="Client Management" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <UserIcon className="text-emerald-600" />
                            Client Management
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review individual customer documents and corporate business applications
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

                {/* TABS */}
                <div className="flex gap-1 overflow-x-auto border-b border-border">
                    <button
                        type="button"
                        onClick={() => handleTabChange('individual')}
                        className={`inline-flex flex-shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                            activeTab === 'individual'
                                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <UserIcon size={16} />
                        Individual Clients
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            activeTab === 'individual'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : 'bg-muted text-muted-foreground'
                        }`}>{kpi.total}</span>
                    </button>
                    
                    <button
                        type="button"
                        onClick={() => handleTabChange('corporate')}
                        className={`inline-flex flex-shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                            activeTab === 'corporate'
                                ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Building2 size={16} />
                        Corporate Clients
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            activeTab === 'corporate'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                                : 'bg-muted text-muted-foreground'
                        }`}>{corporateKpi.total}</span>
                    </button>
                </div>

                {/* KPI CARDS */}
                {activeTab === 'individual' ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard label="Total"    value={kpi.total}    sub="All documents"      icon={FileText}
                            tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40" />
                        <StatCard label="Pending"  value={kpi.pending}  sub="Awaiting review"    icon={Clock}
                            tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                        <StatCard label="Approved" value={kpi.approved} sub="Verified documents" icon={CheckCircle2}
                            tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                        <StatCard label="Rejected" value={kpi.rejected} sub="Not accepted"       icon={XCircle}
                            tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard label="Total"    value={corporateKpi.total}    sub="All companies"      icon={Building2}
                            tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40" />
                        <StatCard label="Pending"  value={corporateKpi.pending}  sub="Awaiting review"    icon={Clock}
                            tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                        <StatCard label="Approved" value={corporateKpi.approved} sub="Verified companies" icon={CheckCircle2}
                            tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                        <StatCard label="Rejected" value={corporateKpi.rejected} sub="Not accepted"       icon={XCircle}
                            tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                    </div>
                )}

                {/* FILTER BAR */}
                <div className="space-y-3 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <form onSubmit={applySearch} className="relative flex-1 min-w-[220px]">
                            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={activeTab === 'individual' ? "Search by name, email, phone, ID number…" : "Search by company name, contact, TIN…"}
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

                        {activeTab === 'individual' && (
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
                        )}
                    </div>
                </div>

                {/* DATA TABLE */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {activeTab === 'individual' ? 'Individual Clients' : 'Corporate Clients'}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {activeTab === 'individual' ? clients.total : corporateClients.total} total
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {activeTab === 'individual' ? (
                            /* -----------------------------
                               INDIVIDUAL TABLE
                            ----------------------------- */
                            <div className="w-full overflow-x-auto">
                                <table className="w-full min-w-[1000px] text-sm">
                                    <thead className="sticky top-0 z-10 bg-card">
                                        <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                            <th className="w-10 px-2 py-3"></th>
                                            <th className="px-4 py-3 font-semibold">Customer</th>
                                            <th className="px-4 py-3 font-semibold">Fayda / ID</th>
                                            <th className="hidden px-4 py-3 font-semibold xl:table-cell">Wallet</th>
                                            <th className="px-4 py-3 font-semibold">Docs</th>
                                            <th className="px-4 py-3 font-semibold">Status</th>
                                            <th className="px-4 py-3 font-semibold">Verified</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {clients.data.map((u) => {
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
                                                                    <div className="truncate font-medium">{name}</div>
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
                                                        <td className="hidden px-4 py-3 xl:table-cell">
                                                            <div className="flex flex-col gap-0.5 text-[11px]">
                                                                <div className="flex items-center gap-1.5">
                                                                    <Wallet size={10} className="text-emerald-600" />
                                                                    <span className="font-semibold tabular-nums">
                                                                        {fmtETB(u.wallet.balance_etb)} ETB
                                                                    </span>
                                                                </div>
                                                                {u.wallet.total_spent > 0 && (
                                                                    <div className="flex items-center gap-1.5 text-amber-600">
                                                                        <TrendingUp size={10} />
                                                                        <span className="tabular-nums">
                                                                            {fmtETB(u.wallet.total_spent)} spent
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
                                                            <Toggle
                                                                checked={u.is_verified_badge}
                                                                onChange={() => toggleVerified(u)}
                                                                disabled={busyUser === u.id}
                                                                labelOn="Verified"
                                                                labelOff="Verify"
                                                                icon={ShieldCheck}
                                                                tone="emerald"
                                                            />
                                                        </td>
                                                    </tr>
                                                    {isOpen && (
                                                        <tr className="border-b bg-muted/20">
                                                            <td colSpan={7} className="px-6 py-4">
                                                                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                                    <FileText size={12} /> Documents ({u.documents.length})
                                                                </div>
                                                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                                                    {u.documents.map((d) => (
                                                                        <div key={d.id} className="flex flex-col overflow-hidden rounded-lg border bg-card shadow-sm p-3">
                                                                            <div className="flex items-start justify-between gap-2">
                                                                                <div className="min-w-0">
                                                                                    <div className="truncate text-sm font-semibold">{d.type_label}</div>
                                                                                    <div className="text-[11px] text-muted-foreground">{d.size_human}</div>
                                                                                </div>
                                                                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(d.status)}`}>
                                                                                    {statusIcon(d.status)} {d.status}
                                                                                </span>
                                                                            </div>
                                                                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                                                                <button type="button" onClick={() => setViewerDoc(d)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted">
                                                                                    <Eye size={12} /> View
                                                                                </button>
                                                                                {d.status === 'pending' && (
                                                                                    <>
                                                                                        <button type="button" onClick={() => approveDoc(d, u)} disabled={busy === d.id} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                                                                                            {busy === d.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />} Approve
                                                                                        </button>
                                                                                        <button type="button" onClick={() => rejectDoc(d, u)} disabled={busy === d.id} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400">
                                                                                            {busy === d.id ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />} Reject
                                                                                        </button>
                                                                                    </>
                                                                                )}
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
                                        {clients.data.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="py-12 text-center">
                                                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                                        <CheckCircle2 size={22} className="text-emerald-600" />
                                                    </div>
                                                    <p className="mt-3 text-sm font-semibold">No customers here</p>
                                                    <p className="mt-1 text-xs text-muted-foreground">Nothing to review in this category.</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            /* -----------------------------
                               CORPORATE TABLE
                            ----------------------------- */
                            <div className="w-full overflow-x-auto">
                                <table className="w-full min-w-[1000px] text-sm">
                                    <thead className="sticky top-0 z-10 bg-card">
                                        <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                            <th className="w-10 px-2 py-3"></th>
                                            <th className="px-4 py-3 font-semibold">Company</th>
                                            <th className="px-4 py-3 font-semibold">Contact</th>
                                            <th className="px-4 py-3 font-semibold">TIN / License</th>
                                            <th className="px-4 py-3 font-semibold">Status</th>
                                            <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {corporateClients.data.map((c) => {
                                            const isOpen = expanded === c.id;
                                            return (
                                                <React.Fragment key={c.id}>
                                                    <tr className="border-b hover:bg-muted/40">
                                                        <td className="px-2 py-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpanded(isOpen ? null : c.id)}
                                                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted"
                                                            >
                                                                {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                                            </button>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                {c.logo_url ? (
                                                                    <img src={c.logo_url} alt={c.company_name} className="h-9 w-9 rounded-lg object-cover" />
                                                                ) : (
                                                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                                                                        <Building2 size={16} />
                                                                    </div>
                                                                )}
                                                                <div className="min-w-0">
                                                                    <div className="truncate font-medium">{c.company_name}</div>
                                                                    <div className="text-[11px] text-muted-foreground">{c.industry ?? '—'}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="text-xs font-medium">{c.contact_name}</div>
                                                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                <Mail size={10} /> {c.contact_email}
                                                            </div>
                                                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                <Phone size={10} /> {c.contact_phone}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-xs">
                                                            <div className="font-mono">{c.tin_number ?? '—'}</div>
                                                            <div className="font-mono text-muted-foreground">{c.business_license_no ?? '—'}</div>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(c.status)}`}>
                                                                {statusIcon(c.status)} {c.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {c.status === 'pending' && (
                                                                <div className="flex items-center justify-end gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => approveCorporate(c)}
                                                                        disabled={busyCorp === c.id}
                                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                                                    >
                                                                        {busyCorp === c.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />} Approve
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => rejectCorporate(c)}
                                                                        disabled={busyCorp === c.id}
                                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                                                    >
                                                                        {busyCorp === c.id ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />} Reject
                                                                    </button>
                                                                </div>
                                                            )}
                                                            {c.status !== 'pending' && (
                                                                <div className="text-right text-[11px] text-muted-foreground">
                                                                    {c.status === 'approved' ? 'Approved' : 'Rejected'}
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>

                                                    {isOpen && (
                                                        <tr className="border-b bg-muted/20">
                                                            <td colSpan={6} className="px-6 py-4">
                                                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                                                    {/* Company Details */}
                                                                    <div className="space-y-2 text-sm">
                                                                        <h4 className="font-semibold text-muted-foreground uppercase text-[11px]">Company Details</h4>
                                                                        <div className="grid grid-cols-3 gap-1 text-xs">
                                                                            <span className="text-muted-foreground">Legal Name:</span>
                                                                            <span className="col-span-2 font-medium">{c.legal_name ?? '—'}</span>
                                                                            <span className="text-muted-foreground">Size:</span>
                                                                            <span className="col-span-2 font-medium">{c.company_size ?? '—'}</span>
                                                                            <span className="text-muted-foreground">Est. Year:</span>
                                                                            <span className="col-span-2 font-medium">{c.established_year ?? '—'}</span>
                                                                            <span className="text-muted-foreground">Website:</span>
                                                                            <a href={c.website ?? '#'} target="_blank" rel="noreferrer" className="col-span-2 text-blue-600 hover:underline truncate">{c.website ?? '—'}</a>
                                                                        </div>
                                                                    </div>
                                                                    
                                                                    {/* Address & Billing */}
                                                                    <div className="space-y-2 text-sm">
                                                                        <h4 className="font-semibold text-muted-foreground uppercase text-[11px]">Address & Billing</h4>
                                                                        <div className="grid grid-cols-3 gap-1 text-xs">
                                                                            <span className="text-muted-foreground">Address:</span>
                                                                            <span className="col-span-2 font-medium">{c.address_line ?? '—'}</span>
                                                                            <span className="text-muted-foreground">City:</span>
                                                                            <span className="col-span-2 font-medium">{[c.sub_city, c.woreda, c.city].filter(Boolean).join(', ')}</span>
                                                                            <span className="text-muted-foreground">Billing Email:</span>
                                                                            <span className="col-span-2 font-medium">{c.billing_email ?? '—'}</span>
                                                                        </div>
                                                                    </div>
                                                                    
                                                                    {/* Bank Info */}
                                                                    <div className="space-y-2 text-sm">
                                                                        <h4 className="font-semibold text-muted-foreground uppercase text-[11px]">Bank Details</h4>
                                                                        <div className="grid grid-cols-3 gap-1 text-xs">
                                                                            <span className="text-muted-foreground">Bank:</span>
                                                                            <span className="col-span-2 font-medium">{c.bank_name ?? '—'}</span>
                                                                            <span className="text-muted-foreground">Account Name:</span>
                                                                            <span className="col-span-2 font-medium">{c.bank_account_name ?? '—'}</span>
                                                                            <span className="text-muted-foreground">Account No:</span>
                                                                            <span className="col-span-2 font-mono font-medium">{c.bank_account_number ?? '—'}</span>
                                                                        </div>
                                                                    </div>

                                                                    {/* Documents */}
                                                                    <div className="space-y-2 text-sm">
                                                                        <h4 className="font-semibold text-muted-foreground uppercase text-[11px]">Documents</h4>
                                                                        <div className="flex flex-col gap-2">
                                                                            {c.license_doc_url ? (
                                                                                <a
                                                                                    href={c.license_doc_url}
                                                                                    target="_blank"
                                                                                    rel="noreferrer"
                                                                                    className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted text-blue-600"
                                                                                >
                                                                                    <FileText size={14} />
                                                                                    Business License
                                                                                </a>
                                                                            ) : (
                                                                                <div className="text-xs text-muted-foreground">No license uploaded</div>
                                                                            )}

                                                                            {c.tin_doc_url ? (
                                                                                <a
                                                                                    href={c.tin_doc_url}
                                                                                    target="_blank"
                                                                                    rel="noreferrer"
                                                                                    className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted text-blue-600"
                                                                                >
                                                                                    <FileText size={14} />
                                                                                    TIN Document
                                                                                </a>
                                                                            ) : (
                                                                                <div className="text-xs text-muted-foreground">No TIN uploaded</div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                
                                                                {c.rejection_reason && (
                                                                    <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                                                        <strong>Rejection Reason:</strong> {c.rejection_reason}
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                        {corporateClients.data.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center">
                                                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950/40">
                                                        <Building2 size={22} className="text-blue-600" />
                                                    </div>
                                                    <p className="mt-3 text-sm font-semibold">No corporate clients here</p>
                                                    <p className="mt-1 text-xs text-muted-foreground">Nothing to review in this category.</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* PAGINATION (Shared for both tabs) */}
                        {((activeTab === 'individual' && clients.last_page > 1) || (activeTab === 'corporate' && corporateClients.last_page > 1)) && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {activeTab === 'individual' ? clients.current_page : corporateClients.current_page} of {activeTab === 'individual' ? clients.last_page : corporateClients.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {(activeTab === 'individual' ? clients.links : corporateClients.links).map((link, i) => {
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

            <DocViewerModal doc={viewerDoc} onClose={() => setViewerDoc(null)} />
        </AppLayout>
    );
}