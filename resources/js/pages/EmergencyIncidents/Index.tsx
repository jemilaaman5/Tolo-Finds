import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Siren,
    Search,
    RefreshCw,
    CheckCircle2,
    Clock,
    XCircle,
    AlertTriangle,
    Loader2,
    Sparkles,
    ChevronDown,
    Filter,
    User as UserIcon,
    Mail,
    Phone,
    ShieldAlert,
    Zap,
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

interface IncidentRow {
    id: number;
    type: string | null;
    order_id: string | number | null;
    status: string;
    priority: string;
    summary: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    reporter_name?: string | null;
    reporter_phone?: string | null;
    reporter_email?: string | null;
    reporter_id?: number | null;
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
    stats: { open: number; investigating: number; resolved_today: number; critical_open: number };
    incidents: Paginated<IncidentRow>;
    types: string[];
    filters: { q: string; priority: string | null; type: string | null };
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
    if (k === 'open')          return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (k === 'investigating') return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    if (k === 'resolved')      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'closed')        return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    return 'bg-muted text-muted-foreground';
};

const priorityTone = (p: string) => {
    const k = p.toLowerCase();
    if (k === 'critical') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (k === 'high')     return 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400';
    if (k === 'normal')   return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    return 'bg-muted text-muted-foreground';
};

const tabIcon = (key: string) => {
    switch (key) {
        case 'open':          return <ShieldAlert size={14} />;
        case 'investigating': return <Clock size={14} />;
        case 'resolved':      return <CheckCircle2 size={14} />;
        case 'closed':        return <XCircle size={14} />;
        default:              return <Siren size={14} />;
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

export default function EmergencyIncidentsIndex({
    tab, tabs, stats, incidents, types, filters,
}: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [search, setSearch] = useState(filters.q ?? '');
    const [priority, setPriority] = useState<string>(filters.priority ?? '');
    const [type, setType] = useState<string>(filters.type ?? '');
    const [loading, setLoading] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);
    useEffect(() => { setSearch(filters.q ?? ''); }, [filters.q]);
    useEffect(() => { setPriority(filters.priority ?? ''); }, [filters.priority]);
    useEffect(() => { setType(filters.type ?? ''); }, [filters.type]);

    const navigate = (params: Record<string, string | undefined>) => {
        router.get('/emergency-incidents',
            {
                status: tab,
                q: search || undefined,
                priority: priority || undefined,
                type: type || undefined,
                ...params,
            },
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

    const handlePriority = (value: string) => {
        setPriority(value);
        navigate({ status: tab, priority: value || undefined });
    };

    const handleType = (value: string) => {
        setType(value);
        navigate({ status: tab, type: value || undefined });
    };

    const handleRefresh = () => {
        setLoading(true);
        setSearch('');
        setPriority('');
        setType('');
        router.reload({ onFinish: () => setLoading(false) });
    };

    return (
        <AppLayout>
            <Head title="Emergency Incidents" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                            <Zap size={11} />
                            Urgent
                        </div>
                        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <Siren className="text-rose-600" />
                            Emergency Incidents
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Live triage board — respond to critical reports quickly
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
                    <StatCard label="Open" value={stats.open} sub="Awaiting triage" icon={ShieldAlert}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
                    <StatCard label="Investigating" value={stats.investigating} sub="In progress" icon={Clock}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40" accent="text-amber-600" />
                    <StatCard label="Resolved Today" value={stats.resolved_today} sub="Closed in last 24h" icon={CheckCircle2}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40" accent="text-emerald-600" />
                    <StatCard label="Critical Open" value={stats.critical_open} sub="Needs immediate action" icon={AlertTriangle}
                        tone="bg-rose-100 text-rose-600 dark:bg-rose-950/40" accent="text-rose-600" />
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
                                        ? 'border-rose-600 text-rose-700 dark:text-rose-400'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tabIcon(t.key)}
                                {t.label}
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    active
                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                                        : 'bg-muted text-muted-foreground'
                                }`}>{t.count}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
                    <form onSubmit={handleSearch} className="relative flex-1 min-w-[240px]">
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by summary, order #, reporter…"
                            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                        />
                    </form>

                    <div className="relative">
                        <Filter size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <select
                            value={priority}
                            onChange={(e) => handlePriority(e.target.value)}
                            className="h-10 appearance-none rounded-lg border border-border bg-background pl-9 pr-8 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                        >
                            <option value="">All priorities</option>
                            <option value="critical">Critical</option>
                            <option value="high">High</option>
                            <option value="normal">Normal</option>
                            <option value="low">Low</option>
                        </select>
                        <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    </div>

                    <div className="relative">
                        <Siren size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <select
                            value={type}
                            onChange={(e) => handleType(e.target.value)}
                            className="h-10 appearance-none rounded-lg border border-border bg-background pl-9 pr-8 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                        >
                            <option value="">All types</option>
                            {types.map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                        <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    </div>
                </div>

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            {tabs.find((t) => t.key === tab)?.label} Incidents
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {incidents.total} total
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[900px] text-sm">
                                <thead className="sticky top-0 z-10 bg-card">
                                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                                        <th className="px-4 py-3 font-semibold">Incident</th>
                                        <th className="px-4 py-3 font-semibold">Reporter</th>
                                        <th className="px-4 py-3 font-semibold">Priority</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="hidden px-4 py-3 font-semibold md:table-cell">Order</th>
                                        <th className="hidden px-4 py-3 font-semibold sm:table-cell">Reported</th>
                                        <th className="px-4 py-3 text-right font-semibold">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {incidents.data.map((i) => (
                                        <tr key={i.id} className="border-b last:border-0 hover:bg-muted/40">
                                            <td className="px-4 py-3">
                                                <div className="max-w-[320px]">
                                                    <div className="flex items-center gap-2">
                                                        {i.type && (
                                                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                                                                {i.type}
                                                            </span>
                                                        )}
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            #{i.id}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 truncate font-medium">
                                                        {i.summary ?? '—'}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-medium">
                                                    {i.reporter_name ?? '—'}
                                                </div>
                                                {i.reporter_phone && (
                                                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                                        <Phone size={10} />
                                                        {i.reporter_phone}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityTone(i.priority)}`}>
                                                    {i.priority}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(i.status)}`}>
                                                    {i.status}
                                                </span>
                                            </td>
                                            <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                                                {i.order_id ?? '—'}
                                            </td>
                                            <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                                {fmtRelative(i.created_at)}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Link
                                                    href={`/emergency-incidents/${i.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                                                >
                                                    Open
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {incidents.data.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center">
                                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/40">
                                                    <CheckCircle2 size={22} className="text-emerald-600" />
                                                </div>
                                                <p className="mt-3 text-sm font-semibold">All clear</p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    No incidents in this category.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {incidents.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {incidents.current_page} of {incidents.last_page}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {incidents.links.map((link, idx) => {
                                        const isPrev = link.label.includes('Previous');
                                        const isNext = link.label.includes('Next');
                                        if (link.url === null) {
                                            return (
                                                <span key={idx} className="rounded border border-border px-3 py-1 text-xs text-muted-foreground/50">
                                                    {isPrev ? '‹' : isNext ? '›' : link.label}
                                                </span>
                                            );
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => router.visit(link.url!, { preserveState: true, preserveScroll: true })}
                                                className={`rounded border px-3 py-1 text-xs transition-colors ${
                                                    link.active
                                                        ? 'border-rose-600 bg-rose-600 text-white'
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
        </AppLayout>
    );
}