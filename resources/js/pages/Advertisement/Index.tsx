import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Megaphone, Search, Eye, MousePointerClick, CheckCircle2, XCircle,
    ExternalLink, Star, Plus, Pencil, Trash2, Clock, Pause, Play,
    Sparkles, AlertTriangle, Calendar, MapPin, Phone, Mail, Youtube,
    ChevronDown, ChevronUp, Shield, Flag, Loader2, Filter,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/* ════════════════════════════════════════════════
 |  SweetAlert helpers
 * ════════════════════════════════════════════════ */

const swalBase: SweetAlertOptions = {
    buttonsStyling: false,
    customClass: {
        popup: 'rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
        title: 'text-lg font-semibold text-slate-900 dark:text-slate-100',
        htmlContainer: 'text-sm text-slate-600 dark:text-slate-400',
        confirmButton: 'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-semibold text-white mx-1',
        cancelButton: 'inline-flex items-center justify-center h-10 px-5 rounded-lg text-sm font-medium border bg-white mx-1',
        actions: 'gap-2',
    },
};

const confirmAction = ({ title, message, confirmText = 'Yes, continue', danger = false }:
    { title: string; message: string; confirmText?: string; danger?: boolean }) =>
    Swal.fire({
        ...swalBase, icon: danger ? 'warning' : 'question', title, text: message,
        showCancelButton: true, confirmButtonText: confirmText, cancelButtonText: 'Cancel',
        reverseButtons: true, focusCancel: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = danger ? '#e11d48' : '#059669';
        },
    });

const promptReject = async () => {
    const res = await Swal.fire({
        ...swalBase, icon: 'warning', title: 'Reject this advertisement?',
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
    if (flash.success) {
        Swal.fire({ ...swalBase, icon: 'success', title: 'Success', text: flash.success,
            timer: 2200, timerProgressBar: true, showConfirmButton: false });
    } else if (flash.error) {
        Swal.fire({ ...swalBase, icon: 'error', title: 'Error', text: flash.error, confirmButtonText: 'OK' });
    }
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface Ad {
    id: number;
    advertiser_name: string | null;
    advertiser_role: string | null;
    advertiser_email: string | null;
    advertiser_phone: string | null;

    title: string;
    category: string | null;
    description: string | null;
    cover_url: string | null;
    gallery_urls: string[];
    video_url: string | null;
    youtube_id: string | null;
    booking_url: string | null;

    price_label: string;
    price_type: string;
    price: number | null;

    contact_person: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;

    placement: string;
    boost_tier: string;
    target_audience: string;
    sort_order: number;
    tags: string[];

    location_label: string;
    region: string | null;
    city: string | null;
    sub_city: string | null;
    address: string | null;

    starts_at: string | null;
    ends_at: string | null;
    duration_days: number | null;

    status: string;
    live_status: string;
    is_active: boolean;
    rejection_reason: string | null;
    admin_notes: string | null;
    approved_at: string | null;
    reviewed_at: string | null;
    reviewed_by_name: string | null;

    impressions: number;
    clicks: number;
    save_count: number;
    like_count: number;
    comment_count: number;
    report_count: number;

    created_at: string;
    updated_at: string;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    advertisements: Paginated<Ad>;
    filters: { search: string; status: string; placement: string; audience: string; sort: string };
    placements: string[];
    audiences: string[];
    boostTiers: string[];
    statuses: string[];
    stats: {
        total: number; pending: number; approved: number; rejected: number;
        drafts: number; paused: number; expired: number; impressions: number; reports: number;
    };
}

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

const STATUS_TABS = [
    { key: 'pending',  label: 'Pending',  tone: 'amber' },
    { key: 'running',  label: 'Running',  tone: 'emerald' },
    { key: 'approved', label: 'Approved', tone: 'emerald' },
    { key: 'paused',   label: 'Paused',   tone: 'slate' },
    { key: 'rejected', label: 'Rejected', tone: 'rose' },
    { key: 'draft',    label: 'Draft',    tone: 'slate' },
    { key: 'expired',  label: 'Expired',  tone: 'slate' },
    { key: 'all',      label: 'All',      tone: 'slate' },
] as const;

const statusTone = (s: string) => {
    switch (s.toLowerCase()) {
        case 'approved':
        case 'running':
        case 'active':
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
        case 'rejected':
            return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
        case 'pending':
            return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
        case 'paused':
            return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
        case 'expired':
        case 'draft':
        default:
            return 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400';
    }
};

const fmtDate = (v: string | null) => v ? new Date(v).toLocaleDateString('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric',
}) : '—';

/* ════════════════════════════════════════════════
 |  Stat Card
 * ════════════════════════════════════════════════ */

function StatCard({ label, value, sub, icon: Icon, tone = 'bg-muted text-muted-foreground', accent = '' }:
    { label: string; value: string | number; sub?: string; icon: React.ElementType; tone?: string; accent?: string }) {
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
                <div className={`text-3xl font-bold tracking-tight tabular-nums ${accent}`}>{value}</div>
                {sub && <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>}
            </CardContent>
        </Card>
    );
}

/* ════════════════════════════════════════════════
 |  Preview Modal
 * ════════════════════════════════════════════════ */

function PreviewModal({ ad, onClose, onApprove, onReject, onPause, onResume, onFeature, busy }:
    { ad: Ad | null; onClose: () => void; onApprove: (a: Ad) => void; onReject: (a: Ad) => void;
      onPause: (a: Ad) => void; onResume: (a: Ad) => void; onFeature: (a: Ad) => void; busy: number | null }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        if (ad) window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [ad, onClose]);

    if (!ad) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
            <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <div className="min-w-0">
                        <div className="truncate text-base font-semibold">{ad.title}</div>
                        <div className="text-xs text-muted-foreground">
                            by {ad.advertiser_name ?? '—'} · {ad.advertiser_role ?? ''}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusTone(ad.live_status)}`}>
                            {ad.live_status}
                        </span>
                        <button onClick={onClose}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border hover:bg-slate-50 dark:hover:bg-slate-800">
                            <XCircle size={14} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-5">
                    {ad.cover_url && (
                        <img src={ad.cover_url} alt="" className="mb-4 max-h-72 w-full rounded-lg object-cover" />
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 text-sm">
                            <div className="text-xs font-semibold uppercase text-muted-foreground">Campaign</div>
                            <div className="flex items-center gap-2"><MapPin size={12} /> {ad.placement.replace(/_/g, ' ')}</div>
                            <div className="flex items-center gap-2"><Sparkles size={12} /> {ad.boost_tier}</div>
                            <div className="flex items-center gap-2"><Filter size={12} /> Audience: {ad.target_audience}</div>
                            <div className="flex items-center gap-2"><Calendar size={12} /> {fmtDate(ad.starts_at)} → {fmtDate(ad.ends_at)}</div>
                            {ad.price_label && <div className="flex items-center gap-2"><Star size={12} /> {ad.price_label}</div>}
                        </div>

                        <div className="space-y-2 text-sm">
                            <div className="text-xs font-semibold uppercase text-muted-foreground">Contact</div>
                            {ad.contact_person && <div>{ad.contact_person}</div>}
                            {ad.phone && <div className="flex items-center gap-2"><Phone size={12} /> {ad.phone}</div>}
                            {ad.email && <div className="flex items-center gap-2"><Mail size={12} /> {ad.email}</div>}
                            {ad.location_label && <div className="flex items-center gap-2"><MapPin size={12} /> {ad.location_label}</div>}
                        </div>
                    </div>

                    {ad.description && (
                        <div className="mt-4">
                            <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Description</div>
                            <p className="whitespace-pre-wrap text-sm">{ad.description}</p>
                        </div>
                    )}

                    {ad.youtube_id && (
                        <div className="mt-4">
                            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                                <Youtube size={12} /> Video
                            </div>
                            <iframe
                                src={`https://www.youtube.com/embed/${ad.youtube_id}`}
                                className="aspect-video w-full rounded-lg"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                            />
                        </div>
                    )}

                    {ad.gallery_urls.length > 0 && (
                        <div className="mt-4">
                            <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Gallery</div>
                            <div className="grid grid-cols-3 gap-2">
                                {ad.gallery_urls.map((url, i) => (
                                    <img key={i} src={url} alt="" className="h-24 w-full rounded object-cover" />
                                ))}
                            </div>
                        </div>
                    )}

                    {ad.rejection_reason && (
                        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm dark:border-rose-900 dark:bg-rose-950/40">
                            <div className="text-xs font-semibold uppercase text-rose-700 dark:text-rose-400">
                                Rejection reason
                            </div>
                            <p className="mt-1 text-rose-800 dark:text-rose-200">{ad.rejection_reason}</p>
                        </div>
                    )}

                    {ad.admin_notes && (
                        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/40">
                            <div className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-400">
                                Admin notes
                            </div>
                            <p className="mt-1 text-amber-800 dark:text-amber-200">{ad.admin_notes}</p>
                        </div>
                    )}

                    <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="rounded border p-2">
                            <Eye size={12} className="mx-auto text-muted-foreground" />
                            <div className="mt-1 font-bold">{ad.impressions.toLocaleString()}</div>
                            <div className="text-[10px] text-muted-foreground">Views</div>
                        </div>
                        <div className="rounded border p-2">
                            <Star size={12} className="mx-auto text-muted-foreground" />
                            <div className="mt-1 font-bold">{ad.save_count}</div>
                            <div className="text-[10px] text-muted-foreground">Saves</div>
                        </div>
                        <div className="rounded border p-2">
                            <Sparkles size={12} className="mx-auto text-muted-foreground" />
                            <div className="mt-1 font-bold">{ad.like_count}</div>
                            <div className="text-[10px] text-muted-foreground">Likes</div>
                        </div>
                        <div className="rounded border p-2">
                            <Flag size={12} className="mx-auto text-muted-foreground" />
                            <div className="mt-1 font-bold">{ad.report_count}</div>
                            <div className="text-[10px] text-muted-foreground">Reports</div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
                    <div className="text-xs text-muted-foreground">
                        {ad.reviewed_by_name && <>Reviewed by {ad.reviewed_by_name} · </>}
                        {fmtDate(ad.reviewed_at)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {ad.status === 'pending' && (
                            <>
                                <button onClick={() => onApprove(ad)} disabled={busy === ad.id}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                                    {busy === ad.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                                    Approve
                                </button>
                                <button onClick={() => onReject(ad)} disabled={busy === ad.id}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400">
                                    <XCircle size={12} />
                                    Reject
                                </button>
                            </>
                        )}
                        {ad.status === 'active' && (
                            <button onClick={() => onPause(ad)} disabled={busy === ad.id}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-4 text-xs font-semibold hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700">
                                <Pause size={12} /> Pause
                            </button>
                        )}
                        {ad.status === 'paused' && (
                            <button onClick={() => onResume(ad)} disabled={busy === ad.id}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700">
                                <Play size={12} /> Resume
                            </button>
                        )}
                        {ad.boost_tier !== 'premium' && (
                            <button onClick={() => onFeature(ad)} disabled={busy === ad.id}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                                <Sparkles size={12} /> Boost
                            </button>
                        )}
                        <Link href={`/advertisement/${ad.id}/edit`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-4 text-xs font-semibold hover:bg-slate-50 dark:bg-slate-800">
                            <Pencil size={12} /> Edit
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Main Page
 * ════════════════════════════════════════════════ */

export default function AdvertisementIndex({ advertisements, filters, placements, audiences, stats }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.search);
    const [selected, setSelected] = useState<number[]>([]);
    const [busy, setBusy] = useState<number | null>(null);
    const [viewerAd, setViewerAd] = useState<Ad | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);

    const navigate = (patch: Partial<Props['filters']>) => {
        setLoading(true);
        router.get('/advertisement', { ...filters, ...patch }, {
            preserveScroll: true, replace: true,
            onFinish: () => setLoading(false),
        });
    };

    const applySearch = (e: React.FormEvent) => {
        e.preventDefault();
        navigate({ search });
    };

    const toggleSelect = (id: number) => {
        setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
    };

    const toggleSelectAll = () => {
        if (selected.length === advertisements.data.length) setSelected([]);
        else setSelected(advertisements.data.map((a) => a.id));
    };

    /* ── Single actions ── */

    const doApprove = (ad: Ad) => {
        confirmAction({
            title: 'Approve this advertisement?',
            message: `"${ad.title}" will become visible on the site.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(ad.id);
            router.post(`/advertisement/${ad.id}/approve`, {}, {
                preserveScroll: true,
                onFinish: () => { setBusy(null); setViewerAd(null); },
            });
        });
    };

    const doReject = (ad: Ad) => {
        promptReject().then(({ confirmed, reason }) => {
            if (!confirmed) return;
            if (reason.trim().length < 5) {
                Swal.fire({ ...swalBase, icon: 'error', title: 'Reason required',
                    text: 'Provide at least 5 characters.', confirmButtonText: 'OK' });
                return;
            }
            setBusy(ad.id);
            router.post(`/advertisement/${ad.id}/reject`, { reason }, {
                preserveScroll: true,
                onFinish: () => { setBusy(null); setViewerAd(null); },
            });
        });
    };

    const doPause = (ad: Ad) => {
        setBusy(ad.id);
        router.post(`/advertisement/${ad.id}/pause`, {}, {
            preserveScroll: true,
            onFinish: () => { setBusy(null); setViewerAd(null); },
        });
    };

    const doResume = (ad: Ad) => {
        setBusy(ad.id);
        router.post(`/advertisement/${ad.id}/resume`, {}, {
            preserveScroll: true,
            onFinish: () => { setBusy(null); setViewerAd(null); },
        });
    };

    const doFeature = (ad: Ad) => {
        setBusy(ad.id);
        router.post(`/advertisement/${ad.id}/feature`, {}, {
            preserveScroll: true,
            onFinish: () => { setBusy(null); setViewerAd(null); },
        });
    };

    const destroy = (ad: Ad) => {
        confirmAction({
            title: 'Delete this advertisement?',
            message: `"${ad.title}" will be permanently removed.`,
            confirmText: 'Yes, delete it',
            danger: true,
        }).then((res) => {
            if (!res.isConfirmed) return;
            router.delete(`/advertisement/${ad.id}`, { preserveScroll: true });
        });
    };

    /* ── Bulk actions ── */

    const bulkApprove = () => {
        if (!selected.length) return;
        confirmAction({ title: `Approve ${selected.length} ads?`, message: 'They will become visible on the site.' })
            .then((r) => {
                if (!r.isConfirmed) return;
                router.post('/advertisement/bulk/approve', { ids: selected }, {
                    preserveScroll: true, onSuccess: () => setSelected([]),
                });
            });
    };

    const bulkReject = () => {
        if (!selected.length) return;
        promptReject().then(({ confirmed, reason }) => {
            if (!confirmed || reason.trim().length < 5) return;
            router.post('/advertisement/bulk/reject', { ids: selected, reason }, {
                preserveScroll: true, onSuccess: () => setSelected([]),
            });
        });
    };

    const bulkDelete = () => {
        if (!selected.length) return;
        confirmAction({
            title: `Delete ${selected.length} ads?`,
            message: 'This cannot be undone.',
            confirmText: 'Yes, delete them',
            danger: true,
        }).then((r) => {
            if (!r.isConfirmed) return;
            router.post('/advertisement/bulk/destroy', { ids: selected }, {
                preserveScroll: true, onSuccess: () => setSelected([]),
            });
        });
    };

    return (
        <AppLayout>
            <Head title="Advertisement Management" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Megaphone className="text-emerald-600" />
                            Advertisement Management
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review, approve, and schedule ad campaigns across the platform.
                        </p>
                    </div>
                    <Link href="/advertisement/create">
                        <button className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">
                            <Plus size={16} /> New Advertisement
                        </button>
                    </Link>
                </div>

                {/* KPI */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Pending"     value={stats.pending}     sub="Awaiting review"   icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Running"     value={stats.approved}    sub="Live campaigns"    icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                    <StatCard label="Impressions" value={stats.impressions} sub="Total views"       icon={Eye}
                        tone="bg-blue-100 text-blue-600 dark:bg-blue-950/40" />
                    <StatCard label="Reports"     value={stats.reports}     sub="Flagged by users"  icon={Flag}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">
                    {STATUS_TABS.map((t) => {
                        const count = t.key === 'all' ? stats.total
                            : t.key === 'pending' ? stats.pending
                            : t.key === 'rejected' ? stats.rejected
                            : t.key === 'draft' ? stats.drafts
                            : t.key === 'paused' ? stats.paused
                            : t.key === 'expired' ? stats.expired
                            : t.key === 'running' ? stats.approved
                            : stats.approved;
                        const active = filters.status === t.key;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => navigate({ status: t.key })}
                                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold capitalize transition ${
                                    active ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:bg-muted'
                                }`}
                            >
                                {t.label}
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                    active ? 'bg-white/20' : 'bg-muted-foreground/10'
                                }`}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
                    <form onSubmit={applySearch} className="relative flex-1 min-w-[220px]">
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search title, description, advertiser…"
                            className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </form>

                    <select value={filters.placement} onChange={(e) => navigate({ placement: e.target.value })}
                        className="h-10 rounded-lg border bg-background px-3 text-sm">
                        <option value="all">All placements</option>
                        {placements.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                    </select>

                    <select value={filters.audience} onChange={(e) => navigate({ audience: e.target.value })}
                        className="h-10 rounded-lg border bg-background px-3 text-sm">
                        <option value="all">All audiences</option>
                        {audiences.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>

                    <select value={filters.sort} onChange={(e) => navigate({ sort: e.target.value })}
                        className="h-10 rounded-lg border bg-background px-3 text-sm">
                        <option value="latest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="title">Title A→Z</option>
                        <option value="views">Most viewed</option>
                        <option value="priority">Priority order</option>
                        <option value="ends_at">Ending soon</option>
                    </select>
                </div>

                {/* Bulk bar */}
                {selected.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                            {selected.length} selected
                        </span>
                        <div className="ml-auto flex flex-wrap gap-2">
                            <button onClick={bulkApprove}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">
                                <CheckCircle2 size={12} /> Approve
                            </button>
                            <button onClick={bulkReject}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                                <XCircle size={12} /> Reject
                            </button>
                            <button onClick={bulkDelete}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                                <Trash2 size={12} /> Delete
                            </button>
                            <button onClick={() => setSelected([])}
                                className="h-8 rounded-lg px-3 text-xs font-medium text-muted-foreground hover:bg-muted">
                                Clear
                            </button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <Card>
                    <CardContent className="p-0">
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[1100px] text-sm">
                                <thead className="sticky top-0 z-10 bg-card">
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="w-10 px-3 py-3">
                                            <input type="checkbox"
                                                checked={selected.length === advertisements.data.length && advertisements.data.length > 0}
                                                onChange={toggleSelectAll} />
                                        </th>
                                        <th className="px-4 py-3 font-semibold">Advertisement</th>
                                        <th className="px-4 py-3 font-semibold">Placement</th>
                                        <th className="px-4 py-3 font-semibold">Advertiser</th>
                                        <th className="px-4 py-3 font-semibold">Schedule</th>
                                        <th className="px-4 py-3 text-right font-semibold">Metrics</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {advertisements.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="py-16 text-center">
                                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                                    <Megaphone size={22} className="text-emerald-600" />
                                                </div>
                                                <p className="mt-3 text-sm font-semibold">No advertisements here</p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Nothing to review in this category.
                                                </p>
                                            </td>
                                        </tr>
                                    ) : advertisements.data.map((ad) => (
                                        <tr key={ad.id} className="hover:bg-muted/30">
                                            <td className="px-3 py-3">
                                                <input type="checkbox"
                                                    checked={selected.includes(ad.id)}
                                                    onChange={() => toggleSelect(ad.id)} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    {ad.cover_url ? (
                                                        <img src={ad.cover_url} alt="" className="h-10 w-16 rounded object-cover" />
                                                    ) : (
                                                        <div className="flex h-10 w-16 items-center justify-center rounded bg-muted text-muted-foreground">
                                                            <Megaphone size={16} />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <button
                                                            onClick={() => setViewerAd(ad)}
                                                            className="truncate text-left font-medium hover:text-emerald-600 hover:underline"
                                                        >
                                                            {ad.title}
                                                        </button>
                                                        <div className="truncate text-xs text-muted-foreground">
                                                            {ad.category ?? '—'}
                                                            {ad.youtube_id && ' · ▶ video'}
                                                            {ad.price_label && ` · ${ad.price_label}`}
                                                            {ad.report_count > 0 && (
                                                                <span className="ml-1 rounded bg-rose-100 px-1 text-rose-700">
                                                                    {ad.report_count} reports
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                                                    {ad.placement === 'home_top' && <Star size={10} />}
                                                    {ad.placement.replace(/_/g, ' ')}
                                                </span>
                                                <div className="mt-1 text-[11px] text-muted-foreground">
                                                    tier: {ad.boost_tier} · order: {ad.sort_order}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    audience: {ad.target_audience}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-medium">{ad.advertiser_name ?? '—'}</div>
                                                <div className="text-xs text-muted-foreground">{ad.advertiser_role ?? ''}</div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div>{fmtDate(ad.starts_at)} → {fmtDate(ad.ends_at)}</div>
                                                {ad.duration_days && (
                                                    <div className="text-muted-foreground">{ad.duration_days} days</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right text-xs">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Eye size={11} /> {ad.impressions.toLocaleString()}
                                                </div>
                                                <div className="flex items-center justify-end gap-1 text-muted-foreground">
                                                    <Sparkles size={11} /> {ad.like_count}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(ad.live_status)}`}>
                                                    {ad.live_status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-1">
                                                    {ad.status === 'pending' && (
                                                        <>
                                                            <button onClick={() => doApprove(ad)} disabled={busy === ad.id}
                                                                className="rounded-md p-2 text-emerald-600 hover:bg-emerald-50"
                                                                title="Approve">
                                                                {busy === ad.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                                            </button>
                                                            <button onClick={() => doReject(ad)} disabled={busy === ad.id}
                                                                className="rounded-md p-2 text-rose-600 hover:bg-rose-50"
                                                                title="Reject">
                                                                <XCircle size={14} />
                                                            </button>
                                                        </>
                                                    )}
                                                    {ad.status === 'active' && (
                                                        <button onClick={() => doPause(ad)}
                                                            className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                                                            title="Pause">
                                                            <Pause size={14} />
                                                        </button>
                                                    )}
                                                    {ad.status === 'paused' && (
                                                        <button onClick={() => doResume(ad)}
                                                            className="rounded-md p-2 text-emerald-600 hover:bg-emerald-50"
                                                            title="Resume">
                                                            <Play size={14} />
                                                        </button>
                                                    )}
                                                    <button onClick={() => setViewerAd(ad)}
                                                        className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                                                        title="Preview">
                                                        <Eye size={14} />
                                                    </button>
                                                    <Link href={`/advertisement/${ad.id}/edit`}
                                                        className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                                                        title="Edit">
                                                        <Pencil size={14} />
                                                    </Link>
                                                    <button onClick={() => destroy(ad)}
                                                        className="rounded-md p-2 text-rose-600 hover:bg-accent"
                                                        title="Delete">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {advertisements.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <div className="text-xs text-muted-foreground">
                                    Page {advertisements.current_page} of {advertisements.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {advertisements.links.map((link, i) => {
                                        const isPrev = link.label.includes('Previous');
                                        const isNext = link.label.includes('Next');
                                        if (link.url === null) {
                                            return (
                                                <span key={i} className="rounded border px-3 py-1 text-xs text-muted-foreground/50">
                                                    {isPrev ? '‹' : isNext ? '›' : link.label}
                                                </span>
                                            );
                                        }
                                        return (
                                            <button key={i}
                                                onClick={() => router.visit(link.url!, { preserveState: true, preserveScroll: true })}
                                                className={`rounded border px-3 py-1 text-xs transition ${
                                                    link.active ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-border bg-background hover:bg-muted'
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

            <PreviewModal
                ad={viewerAd}
                onClose={() => setViewerAd(null)}
                onApprove={doApprove}
                onReject={doReject}
                onPause={doPause}
                onResume={doResume}
                onFeature={doFeature}
                busy={busy}
            />
        </AppLayout>
    );
}