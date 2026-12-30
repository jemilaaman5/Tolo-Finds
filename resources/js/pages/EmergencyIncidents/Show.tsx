import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Loader2,
    Save,
    AlertTriangle,
    Clock,
    CheckCircle2,
    XCircle,
    ShieldAlert,
    Siren,
    Phone,
    Mail,
    User as UserIcon,
    Hash,
    MessageSquare,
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

interface Incident {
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

interface Props { incident: Incident }

/* ════════════════════════════════════════════════
 |  Helpers
 * ════════════════════════════════════════════════ */

const fmtDateTime = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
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

const statusOptions = ['open', 'investigating', 'resolved', 'closed'] as const;
const priorityOptions = ['low', 'normal', 'high', 'critical'] as const;

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function EmergencyIncidentsShow({ incident }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [status, setStatus] = useState(incident.status);
    const [priority, setPriority] = useState(incident.priority);
    const [notes, setNotes] = useState(incident.notes ?? '');
    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);

    const saveStatus = (value: string) => {
        if (value === status) return;
        setStatus(value);
        setBusy('status');
        router.put(`/emergency-incidents/${incident.id}/status`, { status: value },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const savePriority = (value: string) => {
        if (value === priority) return;
        setPriority(value);
        setBusy('priority');
        router.put(`/emergency-incidents/${incident.id}/priority`, { priority: value },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const saveNotes = () => {
        setBusy('notes');
        router.put(`/emergency-incidents/${incident.id}/notes`, { notes },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const resolveNow = () => {
        setBusy('resolve');
        router.put(`/emergency-incidents/${incident.id}/resolve`, {},
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const isPriorityCritical = priority.toLowerCase() === 'critical';

    return (
        <AppLayout>
            <Head title={`Incident #${incident.id}`} />

            <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Link
                    href="/emergency-incidents"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 hover:underline dark:text-rose-400"
                >
                    <ArrowLeft size={14} />
                    Back to incidents
                </Link>

                {/* Header */}
                <Card className={isPriorityCritical ? 'border-rose-300 dark:border-rose-900/70' : ''}>
                    <CardContent className="pt-6">
                        {isPriorityCritical && (
                            <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                <AlertTriangle size={14} />
                                Critical incident — requires immediate action
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                            {incident.type && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold uppercase text-muted-foreground">
                                    <Siren size={10} />
                                    {incident.type}
                                </span>
                            )}
                            <span className="font-mono text-xs text-muted-foreground">
                                #{incident.id}
                            </span>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityTone(priority)}`}>
                                {priority}
                            </span>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(status)}`}>
                                {status}
                            </span>
                        </div>

                        <h1 className="mt-3 text-xl font-bold tracking-tight">
                            {incident.summary ?? 'No summary provided'}
                        </h1>

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <Clock size={11} />
                                Reported {fmtDateTime(incident.created_at)}
                            </span>
                            {incident.order_id && (
                                <span className="inline-flex items-center gap-1">
                                    <Hash size={11} />
                                    Order {incident.order_id}
                                </span>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left — details + notes */}
                    <div className="space-y-4 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Incident details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <Field label="Summary">
                                    {incident.summary ?? '—'}
                                </Field>
                                <Field label="Type">
                                    {incident.type ?? '—'}
                                </Field>
                                <Field label="Related order">
                                    {incident.order_id ?? '—'}
                                </Field>
                                <Field label="Last updated">
                                    {fmtDateTime(incident.updated_at)}
                                </Field>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Internal notes</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={6}
                                    maxLength={5000}
                                    placeholder="Add investigation notes, actions taken, follow-ups…"
                                    className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                />
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-muted-foreground">
                                        {notes.length} / 5000
                                    </span>
                                    <button
                                        type="button"
                                        onClick={saveNotes}
                                        disabled={busy === 'notes'}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                                    >
                                        {busy === 'notes'
                                            ? <Loader2 size={14} className="animate-spin" />
                                            : <Save size={14} />}
                                        Save notes
                                    </button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right — controls */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Triage controls</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Status */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Status
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {statusOptions.map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                onClick={() => saveStatus(s)}
                                                disabled={busy === 'status' && status === s}
                                                className={`inline-flex h-9 items-center justify-center rounded-lg border px-2 text-xs font-medium capitalize transition-colors ${
                                                    status === s
                                                        ? 'border-rose-600 bg-rose-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Priority */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Priority
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {priorityOptions.map((p) => (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() => savePriority(p)}
                                                disabled={busy === 'priority' && priority === p}
                                                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium capitalize transition-colors ${
                                                    priority === p
                                                        ? 'border-rose-600 bg-rose-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                            >
                                                {p === 'critical' && <Zap size={11} />}
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Quick resolve */}
                                {status !== 'resolved' && (
                                    <button
                                        type="button"
                                        onClick={resolveNow}
                                        disabled={busy === 'resolve'}
                                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"
                                    >
                                        {busy === 'resolve'
                                            ? <Loader2 size={14} className="animate-spin" />
                                            : <CheckCircle2 size={14} />}
                                        Mark resolved
                                    </button>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Reporter</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex items-center gap-2">
                                    <UserIcon size={12} className="text-muted-foreground" />
                                    <span className="font-medium">
                                        {incident.reporter_name ?? '—'}
                                    </span>
                                </div>
                                {incident.reporter_phone && (
                                    <a
                                        href={`tel:${incident.reporter_phone}`}
                                        className="flex items-center gap-2 text-muted-foreground hover:text-rose-600"
                                    >
                                        <Phone size={12} />
                                        {incident.reporter_phone}
                                    </a>
                                )}
                                {incident.reporter_email && (
                                    <a
                                        href={`mailto:${incident.reporter_email}`}
                                        className="flex items-center gap-2 text-muted-foreground hover:text-rose-600"
                                    >
                                        <Mail size={12} />
                                        {incident.reporter_email}
                                    </a>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Quick actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <QuickAction
                                    icon={<Phone size={13} />}
                                    label="Call reporter"
                                    disabled={!incident.reporter_phone}
                                    onClick={() => {
                                        if (incident.reporter_phone) {
                                            window.location.href = `tel:${incident.reporter_phone}`;
                                        }
                                    }}
                                />
                                <QuickAction
                                    icon={<MessageSquare size={13} />}
                                    label="Message reporter"
                                    disabled={!incident.reporter_email}
                                    onClick={() => {
                                        if (incident.reporter_email) {
                                            window.location.href = `mailto:${incident.reporter_email}`;
                                        }
                                    }}
                                />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helpers
 * ════════════════════════════════════════════════ */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {label}
            </span>
            <span className="text-sm text-foreground/90 whitespace-pre-wrap">{children}</span>
        </div>
    );
}

function QuickAction({
    icon, label, onClick, disabled,
}: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="inline-flex h-9 w-full items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
            {icon}
            {label}
        </button>
    );
}