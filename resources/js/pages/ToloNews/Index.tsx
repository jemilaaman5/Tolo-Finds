import React, { useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Newspaper, Search, RefreshCw, CheckCircle2, Clock, XCircle,
    Loader2, Plus, Trash2, Edit3, Eye, Pin, Bell, Send, ImageIcon,
    Video, X, Upload,
} from 'lucide-react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Card, CardContent, CardHeader, CardTitle,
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

const handleFlash = (flash?: { success?: string; error?: string }) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface NewsPost {
    id: number;
    title: string;
    slug: string | null;
    category: string;
    short_description: string | null;
    content: string;
    priority: string;
    status: string;
    audience: string[];
    send_push: boolean;
    show_in_notifications: boolean;
    pin_to_home: boolean;
    banner_url: string | null;
    gallery: string[];
    video_url: string | null;
    publish_at: string | null;
    expires_at: string | null;
    published_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    author_id: number | null;
    author_name: string | null;
}

interface Props {
    posts: NewsPost[];
    status: string;
    categories: string[];
    priorities: string[];
    stats: { all: number; draft: number; scheduled: number; published: number };
    filters: { q: string };
}

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

const fmtDate = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'published') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'scheduled') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400';
    if (k === 'draft')     return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    return 'bg-muted text-muted-foreground';
};

const priorityTone = (p: string) => {
    const k = p.toLowerCase();
    if (k === 'urgent') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (k === 'high')   return 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400';
    return 'bg-muted text-muted-foreground';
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

export default function ToloNewsIndex({ posts, status, categories, priorities, stats, filters }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [activeStatus, setActiveStatus] = useState(status ?? 'all');
    const [search, setSearch] = useState(filters.q ?? '');
    const [busy, setBusy] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [editorOpen, setEditorOpen] = useState(false);
    const [editing, setEditing] = useState<NewsPost | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/tolo-news',
            { status: activeStatus, q: search || undefined, ...params },
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleStatus = (key: string) => {
        if (key === activeStatus) return;
        setActiveStatus(key);
        navigate({ status: key });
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

    const openCreate = () => {
        setEditing(null);
        setEditorOpen(true);
    };

    const openEdit = (p: NewsPost) => {
        setEditing(p);
        setEditorOpen(true);
    };

    const publishPost = (p: NewsPost) => {
        confirmAction({
            title: 'Publish this news?',
            message: `"${p.title}" will be visible to users immediately.`,
            confirmText: 'Yes, publish',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(p.id);
            router.put(`/tolo-news/${p.id}/publish`, {}, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    const deletePost = (p: NewsPost) => {
        confirmAction({
            title: 'Delete this news?',
            message: `"${p.title}" will be permanently deleted.`,
            confirmText: 'Yes, delete',
            danger: true,
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(p.id);
            router.delete(`/tolo-news/${p.id}`, {
                preserveScroll: true,
                onFinish: () => setBusy(null),
            });
        });
    };

    return (
        <AppLayout>
            <Head title="TOLO News" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Newspaper className="text-emerald-600" />
                            TOLO News
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Publish announcements, promos, and updates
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
                            onClick={openCreate}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                            <Plus size={14} />
                            New Post
                        </button>
                    </div>
                </div>

                {/* KPI */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Total"     value={stats.all}       sub="All posts"        icon={Newspaper}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40" />
                    <StatCard label="Draft"     value={stats.draft}     sub="Not published"    icon={Edit3}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Scheduled" value={stats.scheduled} sub="Awaiting publish" icon={Clock}
                        tone="bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40" accent="text-indigo-600" />
                    <StatCard label="Published" value={stats.published} sub="Live"             icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                </div>

                {/* Tabs */}
                <div className="flex gap-1 overflow-x-auto border-b border-border">
                    {[
                        { key: 'all',       label: 'All',       count: stats.all },
                        { key: 'draft',     label: 'Draft',     count: stats.draft },
                        { key: 'scheduled', label: 'Scheduled', count: stats.scheduled },
                        { key: 'published', label: 'Published', count: stats.published },
                    ].map((t) => {
                        const active = activeStatus === t.key;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => handleStatus(t.key)}
                                className={`inline-flex flex-shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                                    active
                                        ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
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

                {/* Search */}
                <form onSubmit={handleSearch} className="relative">
                    <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search news by title or summary…"
                        className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                </form>

                {/* Grid */}
                {posts.length === 0 ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                <Newspaper size={26} className="text-emerald-600" />
                            </div>
                            <p className="mt-4 text-base font-semibold">No news posts</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Create your first post to get started.
                            </p>
                            <button
                                type="button"
                                onClick={openCreate}
                                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                <Plus size={14} />
                                New Post
                            </button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {posts.map((p) => (
                            <Card key={p.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
                                {p.banner_url && (
                                    <div className="h-40 w-full overflow-hidden bg-muted">
                                        <img
                                            src={p.banner_url}
                                            alt={p.title}
                                            className="h-full w-full object-cover"
                                            onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                                        />
                                    </div>
                                )}
                                <CardContent className="flex flex-1 flex-col gap-3 p-5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(p.status)}`}>
                                            {p.status}
                                        </span>
                                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${priorityTone(p.priority)}`}>
                                            {p.priority}
                                        </span>
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                                            {p.category}
                                        </span>
                                    </div>

                                    <div>
                                        <h3 className="line-clamp-2 font-semibold">{p.title}</h3>
                                        {p.short_description && (
                                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                {p.short_description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Flags */}
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                        {p.send_push && (
                                            <span className="inline-flex items-center gap-1">
                                                <Send size={10} /> Push
                                            </span>
                                        )}
                                        {p.show_in_notifications && (
                                            <span className="inline-flex items-center gap-1">
                                                <Bell size={10} /> Notif
                                            </span>
                                        )}
                                        {p.pin_to_home && (
                                            <span className="inline-flex items-center gap-1">
                                                <Pin size={10} /> Pinned
                                            </span>
                                        )}
                                        {p.gallery.length > 0 && (
                                            <span className="inline-flex items-center gap-1">
                                                <ImageIcon size={10} /> {p.gallery.length}
                                            </span>
                                        )}
                                        {p.video_url && (
                                            <span className="inline-flex items-center gap-1">
                                                <Video size={10} /> Video
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-auto flex items-center justify-between border-t pt-3 text-[11px] text-muted-foreground">
                                        <span>{p.author_name ?? 'Admin'}</span>
                                        <span>{fmtDate(p.published_at ?? p.created_at)}</span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {p.status !== 'published' && (
                                            <button
                                                type="button"
                                                onClick={() => publishPost(p)}
                                                disabled={busy === p.id}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                            >
                                                {busy === p.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                                                Publish
                                            </button>
                                        )}
                                        {p.banner_url && (
                                            <a
                                                href={p.banner_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted"
                                            >
                                                <Eye size={12} />
                                                Preview
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => openEdit(p)}
                                            disabled={busy === p.id}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted disabled:opacity-60"
                                        >
                                            <Edit3 size={12} />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => deletePost(p)}
                                            disabled={busy === p.id}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                        >
                                            {busy === p.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                                        </button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Editor drawer */}
            {editorOpen && (
                <NewsEditor
                    post={editing}
                    categories={categories}
                    priorities={priorities}
                    onClose={() => setEditorOpen(false)}
                />
            )}
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  News editor (drawer)
 * ════════════════════════════════════════════════ */

function NewsEditor({
    post, categories, priorities, onClose,
}: {
    post: NewsPost | null;
    categories: string[];
    priorities: string[];
    onClose: () => void;
}) {
    const [busy, setBusy] = useState(false);

    const [title, setTitle] = useState(post?.title ?? '');
    const [category, setCategory] = useState(post?.category ?? categories[0] ?? '');
    const [priority, setPriority] = useState(post?.priority ?? 'normal');
    const [shortDescription, setShortDescription] = useState(post?.short_description ?? '');
    const [content, setContent] = useState(post?.content ?? '');
    const [sendPush, setSendPush] = useState(post?.send_push ?? false);
    const [showNotif, setShowNotif] = useState(post?.show_in_notifications ?? true);
    const [pinHome, setPinHome] = useState(post?.pin_to_home ?? false);
    const [publishAt, setPublishAt] = useState(post?.publish_at?.slice(0, 16) ?? '');
    const [expiresAt, setExpiresAt] = useState(post?.expires_at?.slice(0, 16) ?? '');

    const [banner, setBanner] = useState<File | null>(null);
    const [gallery, setGallery] = useState<File[]>([]);
    const [video, setVideo] = useState<File | null>(null);

    const submit = (action: 'draft' | 'publish') => {
        if (!title.trim()) return toastError('Title is required.');
        if (!category) return toastError('Category is required.');
        if (!content.trim()) return toastError('Content is required.');

        const fd = new FormData();
        fd.append('title', title);
        fd.append('category', category);
        fd.append('priority', priority);
        fd.append('short_description', shortDescription);
        fd.append('content', content);
        fd.append('send_push', sendPush ? '1' : '0');
        fd.append('show_in_notifications', showNotif ? '1' : '0');
        fd.append('pin_to_home', pinHome ? '1' : '0');
        if (publishAt) fd.append('publish_at', publishAt);
        if (expiresAt) fd.append('expires_at', expiresAt);
        fd.append('action', action);
        if (banner) fd.append('banner', banner);
        gallery.forEach((f, i) => fd.append(`gallery[${i}]`, f));
        if (video) fd.append('video', video);

        setBusy(true);

        const url = post ? `/tolo-news/${post.id}` : '/tolo-news';
        const method = post ? 'post' : 'post'; // Laravel needs POST + _method for files
        if (post) fd.append('_method', 'put');

        router.post(url, fd as any, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toastSuccess(post ? 'News updated.' : 'News saved.');
            },
            onError: (errs: Record<string, string>) => {
                const first = Object.values(errs)[0];
                toastError(first ?? 'Please check the form and try again.');
            },
            onFinish: () => setBusy(false),
        });
    };

    // ESC + scroll lock
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[100] flex justify-end">
            <div className="absolute inset-0 bg-black/60" onClick={onClose} />

            <div className="relative h-full w-full max-w-2xl overflow-y-auto bg-tolo-bg shadow-2xl">
                {/* Header */}
                <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-tolo-bg px-6 py-4">
                    <h2 className="text-lg font-bold">
                        {post ? 'Edit News' : 'Create News'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="space-y-5 px-6 py-6">
                    <Field label="Title" required>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={200}
                            className="input-base"
                        />
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Category" required>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="input-base"
                            >
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Priority">
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="input-base"
                            >
                                {priorities.map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </Field>
                    </div>

                    <Field label="Short description">
                        <input
                            type="text"
                            value={shortDescription}
                            onChange={(e) => setShortDescription(e.target.value)}
                            maxLength={500}
                            className="input-base"
                        />
                    </Field>

                    <Field label="Content" required>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            rows={8}
                            className="input-base resize-y"
                        />
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Publish at (optional)">
                            <input
                                type="datetime-local"
                                value={publishAt}
                                onChange={(e) => setPublishAt(e.target.value)}
                                className="input-base"
                            />
                        </Field>
                        <Field label="Expires at (optional)">
                            <input
                                type="datetime-local"
                                value={expiresAt}
                                onChange={(e) => setExpiresAt(e.target.value)}
                                className="input-base"
                            />
                        </Field>
                    </div>

                    {/* Toggles */}
                    <div className="space-y-2 rounded-xl border p-4">
                        <Toggle label="Send push notification" checked={sendPush} onChange={setSendPush} />
                        <Toggle label="Show in notifications" checked={showNotif} onChange={setShowNotif} />
                        <Toggle label="Pin to home" checked={pinHome} onChange={setPinHome} />
                    </div>

                    {/* Files */}
                    <Field label="Banner image">
                        <FileInput
                            accept="image/*"
                            onChange={(f) => setBanner(Array.isArray(f) ? (f[0] ?? null) : f)}
                            current={banner}
                        />
                    </Field>

                    <Field label="Gallery images">
                        <FileInput
                            accept="image/*"
                            multiple
                            onChange={(files) => setGallery(Array.isArray(files) ? files : [files])}
                            currentCount={gallery.length}
                        />
                    </Field>

                    <Field label="Video (optional)">
                        <FileInput
                            accept="video/*"
                            onChange={(f) => setVideo(Array.isArray(f) ? (f[0] ?? null) : f)}
                            current={video}
                        />
                    </Field>
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-tolo-bg px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-10 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
                    >
                        Cancel
                    </button>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => submit('draft')}
                            disabled={busy}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold hover:bg-muted disabled:opacity-60"
                        >
                            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
                            Save Draft
                        </button>
                        <button
                            type="button"
                            onClick={() => submit('publish')}
                            disabled={busy}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                            {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                            Publish Now
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Small components
 * ════════════════════════════════════════════════ */

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
    return (
        <label className="block">
            <span className="text-sm font-medium text-foreground">
                {label}
                {required && <span className="ml-0.5 text-red-500">*</span>}
            </span>
            <div className="mt-1.5">{children}</div>
        </label>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-foreground">{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-emerald-600' : 'bg-border'}`}
            >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
            </button>
        </div>
    );
}

function FileInput({
    accept,
    multiple,
    onChange,
    current,
    currentCount,
}: {
    accept?: string;
    multiple?: boolean;
    onChange: (f: File | File[]) => void;
    current?: File | null;
    currentCount?: number;
}) {
    const id = `file-${Math.random().toString(36).slice(2)}`;

    return (
        <div>
            <label
                htmlFor={id}
                className="flex items-center justify-between gap-3 rounded-lg border-2 border-dashed border-border p-3 cursor-pointer hover:border-emerald-500"
            >
                <div className="flex items-center gap-3">
                    <Upload className="h-5 w-5 text-emerald-600" />
                    <div className="text-sm text-foreground">
                        {current ? current.name : currentCount ? `${currentCount} files selected` : 'Click to upload'}
                    </div>
                </div>
                <span className="text-xs text-muted-foreground">
                    {accept?.includes('video') ? 'Video' : 'Image'} · max 8 MB
                </span>
                <input
                    id={id}
                    type="file"
                    accept={accept}
                    multiple={multiple}
                    className="hidden"
                    onChange={(e) => {
                        const files = e.target.files;
                        if (!files || files.length === 0) return;
                        if (multiple) onChange(Array.from(files));
                        else onChange(files[0]);
                        e.target.value = '';
                    }}
                />
            </label>
        </div>
    );
}