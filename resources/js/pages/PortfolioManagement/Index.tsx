import React, { useEffect, useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    FolderKanban,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
    Sparkles,
    ImageIcon,
    BadgeCheck,
    ArrowUpDown,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    User,
    Phone,
    Mail,
    ShieldCheck,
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
    Swal.fire({ ...swalBase, icon: 'success', title, text: message, timer: 2200, timerProgressBar: true, showConfirmButton: false });

const toastError = (message: string, title = 'Something went wrong') =>
    Swal.fire({
        ...swalBase, icon: 'error', title, text: message, confirmButtonText: 'OK',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });

const promptNotes = async ({
    title, confirmText, danger = false, placeholder,
}: {
    title: string;
    confirmText: string;
    danger?: boolean;
    placeholder?: string;
}) => {
    const res = await Swal.fire({
        ...swalBase,
        icon: danger ? 'warning' : 'question',
        title,
        input: 'textarea',
        inputPlaceholder: placeholder ?? 'Add a note (optional, max 500)…',
        inputAttributes: { maxlength: '500' },
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: 'Cancel',
        reverseButtons: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = danger ? '#e11d48' : '#059669';
        },
    });
    return res.isConfirmed ? { confirmed: true, notes: (res.value as string) ?? '' } : { confirmed: false, notes: '' };
};

const confirmAction = ({
    title, message, confirmText = 'Yes, continue', danger = false,
}: { title: string; message: string; confirmText?: string; danger?: boolean }) =>
    Swal.fire({
        ...swalBase,
        icon: danger ? 'warning' : 'question',
        title, text: message,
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

const handleFlash = (flash?: { success?: string; error?: string }) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface TabDef { key: string; label: string; count: number }

interface PortfolioItem {
    id: number;
    title: string;
    description?: string | null;
    image_url?: string | null;
    status: string;
    is_verified_work: boolean;

    created_at: string | null;
    updated_at: string | null;

    provider_name?: string | null;
    provider_phone?: string | null;
    provider_email?: string | null;

    admin_notes?: string | null;
    approved_at?: string | null;

    category?: string | null;
    tags?: string[] | null;
    likes_count?: number | null;
}

interface Props {
    tab: string;
    tabs: TabDef[];
    stats: {
        pending: number;
        active: number;
        rejected: number;
        verified_count: number;
    };
    items: PortfolioItem[];
    filters: { q: string };
}

type SortKey = 'recent' | 'oldest' | 'title';
type ViewFilter = 'all' | 'verified' | 'unverified';

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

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

const tabIcon = (key: string) => {
    switch (key) {
        case 'pending':  return <Clock size={14} />;
        case 'active':   return <CheckCircle2 size={14} />;
        case 'rejected': return <XCircle size={14} />;
        default:         return <FolderKanban size={14} />;
    }
};

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'active' || k === 'approved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'rejected') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
};

/* ════════════════════════════════════════════════
 |  Small components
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
 |  Main
 * ════════════════════════════════════════════════ */

export default function PortfolioManagementIndex({
    tab, tabs, stats, items, filters,
}: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [busy, setBusy] = useState<number | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [sort, setSort] = useState<SortKey>('recent');
    const [view, setView] = useState<ViewFilter>('all');
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);

    /* ---------- Derived list ---------- */

    const visible = useMemo(() => {
        let list = [...items];

        if (view === 'verified') list = list.filter((p) => p.is_verified_work);
        else if (view === 'unverified') list = list.filter((p) => !p.is_verified_work);

        switch (sort) {
            case 'oldest':
                list.sort((a, b) => new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime());
                break;
            case 'title':
                list.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''));
                break;
            default:
                list.sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());
        }

        return list;
    }, [items, sort, view]);

    /* ---------- Actions ---------- */

    const navigate = (nextTab: string, extra: Record<string, string | undefined> = {}) => {
        router.get('/portfolio-management',
            { status: nextTab, q: search || undefined, ...extra },
            { preserveState: true, preserveScroll: true, replace: true });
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

    const handleApprove = (p: PortfolioItem) => {
        promptNotes({
            title: 'Approve this item?',
            confirmText: 'Yes, approve',
            placeholder: 'Optional review note…',
        }).then(({ confirmed, notes }) => {
            if (!confirmed) return;
            setBusy(p.id);
            router.put(`/portfolio-management/${p.id}/approve`, { notes },
                { preserveScroll: true, onFinish: () => setBusy(null) });
        });
    };

    const handleReject = (p: PortfolioItem) => {
        promptNotes({
            title: 'Reject this item?',
            confirmText: 'Yes, reject',
            danger: true,
            placeholder: 'Reason (defaults to policy note)…',
        }).then(({ confirmed, notes }) => {
            if (!confirmed) return;
            setBusy(p.id);
            router.put(`/portfolio-management/${p.id}/reject`, { notes },
                { preserveScroll: true, onFinish: () => setBusy(null) });
        });
    };

    const handleToggleVerify = (p: PortfolioItem) => {
        const wasVerified = p.is_verified_work;
        confirmAction({
            title: wasVerified ? 'Remove verified badge?' : 'Mark as verified work?',
            message: wasVerified
                ? 'This portfolio item will no longer display the verified badge.'
                : 'This item will show the "Verified Work" badge publicly.',
            confirmText: wasVerified ? 'Yes, remove' : 'Yes, verify',
            danger: wasVerified,
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(p.id);
            router.put(`/portfolio-management/${p.id}/verify`, {},
                { preserveScroll: true, onFinish: () => setBusy(null) });
        });
    };

    const hasRows = visible.length > 0;

    return (
        <AppLayout>
            <Head title="Portfolio Management" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <Sparkles size={11} />
                            Content
                        </div>
                        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <FolderKanban className="text-emerald-600" />
                            Portfolio Management
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review, approve, or reject provider portfolio submissions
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
                    <StatCard label="Pending Review" value={stats.pending} sub="Awaiting decision" icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Active" value={stats.active} sub="Published items" icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                    <StatCard label="Rejected" value={stats.rejected} sub="Not approved" icon={XCircle}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                    <StatCard label="Verified Work" value={stats.verified_count} sub="With verified badge" icon={ShieldCheck}
                        tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40" />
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
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                           : 'bg-muted text-muted-foreground'
                                }`}>{t.count}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
                    <div className="inline-flex rounded-lg border bg-background p-0.5">
                        {(['all', 'verified', 'unverified'] as const).map((v) => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => setView(v)}
                                className={`inline-flex h-8 items-center rounded-md px-3 text-xs font-medium transition-colors ${
                                    view === v ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {v === 'all' ? 'All' : v === 'verified' ? 'Verified' : 'Unverified'}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSearch} className="relative flex-1 min-w-[220px]">
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by title, description, or provider…"
                            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </form>

                    <div className="relative">
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value as SortKey)}
                            className="h-10 appearance-none rounded-lg border border-border bg-background pl-9 pr-8 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="recent">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="title">Title (A–Z)</option>
                        </select>
                        <ArrowUpDown size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    </div>
                </div>

                {/* List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {tabs.find((t) => t.key === tab)?.label ?? 'Items'}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {visible.length} shown
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {!hasRows ? (
                            <div className="py-16 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                    <CheckCircle2 size={26} className="text-emerald-600" />
                                </div>
                                <p className="mt-4 text-base font-semibold">All caught up</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    No portfolio items match this view.
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {visible.map((p) => {
                                    const isBusy = busy === p.id;
                                    const isExpanded = expanded === p.id;
                                    return (
                                        <div
                                            key={p.id}
                                            className="rounded-xl border bg-card p-4 transition-shadow hover:shadow-md"
                                        >
                                            {/* Header row */}
                                            <div className="flex items-start gap-4">
                                                {/* Thumbnail */}
                                                <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                                                    {p.image_url ? (
                                                        <img
                                                            src={p.image_url}
                                                            alt={p.title}
                                                            className="h-full w-full object-cover"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).style.display = 'none';
                                                            }}
                                                        />
                                                    ) : (
                                                        <ImageIcon size={22} className="text-muted-foreground" />
                                                    )}
                                                </div>

                                                {/* Title + meta */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="truncate font-semibold">{p.title}</h3>
                                                        {p.is_verified_work && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                                <BadgeCheck size={10} />
                                                                Verified
                                                            </span>
                                                        )}
                                                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusTone(p.status)}`}>
                                                            {p.status}
                                                        </span>
                                                    </div>

                                                    {p.description && (
                                                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                            {p.description}
                                                        </p>
                                                    )}

                                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                                                        {p.provider_name && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <User size={10} />
                                                                {p.provider_name}
                                                            </span>
                                                        )}
                                                        <span className="inline-flex items-center gap-1">
                                                            <Clock size={10} />
                                                            {fmtRelative(p.created_at)}
                                                        </span>
                                                        {typeof p.likes_count === 'number' && p.likes_count > 0 && (
                                                            <span>· {p.likes_count} likes</span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Expand */}
                                                <button
                                                    type="button"
                                                    onClick={() => setExpanded(isExpanded ? null : p.id)}
                                                    className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground hover:bg-muted"
                                                >
                                                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                </button>
                                            </div>

                                            {/* Expanded body */}
                                            {isExpanded && (
                                                <div className="mt-4 space-y-3 border-t pt-4 text-sm">
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        <InfoRow icon={<User size={12} />} label="Provider" value={p.provider_name ?? '—'} />
                                                        <InfoRow icon={<Phone size={12} />} label="Phone" value={p.provider_phone ?? '—'} />
                                                        <InfoRow icon={<Mail size={12} />} label="Email" value={p.provider_email ?? '—'} />
                                                        <InfoRow icon={<FolderKanban size={12} />} label="Category" value={p.category ?? '—'} />
                                                    </div>

                                                    {p.admin_notes && (
                                                        <div className="rounded-lg border bg-muted/40 p-3 text-xs">
                                                            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                                Admin note
                                                            </div>
                                                            <div>{p.admin_notes}</div>
                                                        </div>
                                                    )}

                                                    {p.tags && p.tags.length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {p.tags.map((t, i) => (
                                                                <span key={i} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                                                                    {t}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {p.image_url && (
                                                        <a
                                                            href={p.image_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                                                        >
                                                            <ExternalLink size={12} />
                                                            Open full image
                                                        </a>
                                                    )}
                                                </div>
                                            )}

                                            {/* Actions */}
                                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                                                <button
                                                    type="button"
                                                    disabled={isBusy || p.status === 'active'}
                                                    onClick={() => handleApprove(p)}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    {isBusy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                                                    Approve
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isBusy || p.status === 'rejected'}
                                                    onClick={() => handleReject(p)}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                                >
                                                    {isBusy ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                                                    Reject
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleToggleVerify(p)}
                                                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:opacity-40 ${
                                                        p.is_verified_work
                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                                    }`}
                                                >
                                                    {isBusy ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                                                    {p.is_verified_work ? 'Unverify' : 'Verify'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helper
 * ════════════════════════════════════════════════ */

function InfoRow({
    icon, label, value,
}: { icon: React.ReactNode; label: string; value: string | number }) {
    return (
        <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">{icon}</span>
            <span className="text-muted-foreground">{label}:</span>
            <span className="truncate font-medium">{value}</span>
        </div>
    );
}