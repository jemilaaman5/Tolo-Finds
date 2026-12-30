import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    LifeBuoy,
    Search,
    Plus,
    CheckCircle2,
    Clock,
    XCircle,
    MessageSquare,
    Loader2,
    ChevronDown,
    Inbox,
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

interface TicketRow {
    id: number;
    ticket_no: string;
    subject: string;
    excerpt?: string | null;
    priority: string;
    status: string;
    created_at: string | null;
    updated_at: string | null;
    assignee_name?: string | null;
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
    tabs: TabDef[];
    stats: { open: number; pending: number; resolved: number; total: number };
    tickets: Paginated<TicketRow>;
    filters: { q: string };
}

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

const statusTone = (s: string) => {
    const k = s.toLowerCase();
    if (k === 'open')     return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    if (k === 'pending')  return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    if (k === 'resolved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'closed')   return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    return 'bg-muted text-muted-foreground';
};

const priorityTone = (p: string) => {
    const k = p.toLowerCase();
    if (k === 'urgent') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (k === 'high')   return 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400';
    if (k === 'normal') return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    return 'bg-muted text-muted-foreground';
};

const tabIcon = (key: string) => {
    switch (key) {
        case 'open':     return <Inbox size={14} />;
        case 'pending':  return <Clock size={14} />;
        case 'resolved': return <CheckCircle2 size={14} />;
        case 'closed':   return <XCircle size={14} />;
        default:         return <MessageSquare size={14} />;
    }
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

export default function MyTicketsIndex({ tab, tabs, stats, tickets, filters }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/my-tickets',
            { status: tab, q: search || undefined, ...params },
            { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleTab = (key: string) => {
        if (key === tab) return;
        navigate({ status: key });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        navigate({ status: tab, q: search || undefined });
        setTimeout(() => setLoading(false), 400);
    };

    return (
        <AppLayout>
            <Head title="My Tickets" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <Sparkles size={11} />
                            Help Center
                        </div>
                        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <LifeBuoy className="text-emerald-600" />
                            My Support Tickets
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Create, track, and manage your support requests
                        </p>
                    </div>

                    <Link
                        href="/my-tickets/create"
                        className="inline-flex h-10 items-center gap-2 self-start rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                        <Plus size={15} />
                        New Ticket
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Open" value={stats.open} sub="Waiting for response" icon={Inbox}
                        tone="bg-sky-100 text-sky-600 dark:bg-sky-950/40" accent="text-sky-600" />
                    <StatCard label="In Progress" value={stats.pending} sub="Being handled" icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Resolved" value={stats.resolved} sub="Successfully handled" icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                    <StatCard label="Total" value={stats.total} sub="All-time tickets" icon={MessageSquare}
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
                        placeholder="Search by ticket # or subject…"
                        className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                </form>

                {/* List */}
                {tickets.data.length === 0 ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                <LifeBuoy size={26} className="text-emerald-600" />
                            </div>
                            <p className="mt-4 text-base font-semibold">No tickets yet</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Create your first ticket and our team will get back to you.
                            </p>
                            <Link
                                href="/my-tickets/create"
                                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                            >
                                <Plus size={15} />
                                New Ticket
                            </Link>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-3">
                        {tickets.data.map((t) => (
                            <Link
                                key={t.id}
                                href={`/my-tickets/${t.id}`}
                                className="group block rounded-xl border bg-card p-4 transition-all hover:border-emerald-400 hover:shadow-md"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-[11px] text-muted-foreground">
                                                {t.ticket_no}
                                            </span>
                                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityTone(t.priority)}`}>
                                                {t.priority}
                                            </span>
                                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(t.status)}`}>
                                                {t.status}
                                            </span>
                                        </div>
                                        <div className="mt-1.5 truncate font-semibold text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                                            {t.subject}
                                        </div>
                                        {t.excerpt && (
                                            <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                {t.excerpt}
                                            </div>
                                        )}
                                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <Clock size={10} />
                                                {fmtRelative(t.updated_at)}
                                            </span>
                                            {t.assignee_name && (
                                                <span>· Handled by {t.assignee_name}</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="hidden self-center text-xs font-medium text-emerald-600 group-hover:underline sm:block">
                                        Open →
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {tickets.last_page > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <div className="text-xs text-muted-foreground">
                            Page {tickets.current_page} of {tickets.last_page}
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {tickets.links.map((link, i) => {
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
            </div>
        </AppLayout>
    );
}