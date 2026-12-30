import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Send,
    Loader2,
    Mail,
    Phone,
    User as UserIcon,
    Clock,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    MessageSquare,
    UserCheck,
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

interface Ticket {
    id: number;
    ticket_no: string;
    subject: string;
    body: string;
    excerpt?: string | null;
    priority: string;
    status: string;
    created_at: string | null;
    updated_at: string | null;
    customer_name?: string | null;
    customer_email?: string | null;
    customer_phone?: string | null;
    assignee_name?: string | null;
    assignee_id?: number | null;
}

interface Props {
    ticket: Ticket;
    admins: { id: number; name: string; email: string }[];
}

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

const statusOptions = ['open', 'pending', 'resolved', 'closed'];
const priorityOptions = ['low', 'normal', 'high', 'urgent'];

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function CustomerSupportShow({ ticket, admins }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [reply, setReply] = useState('');
    const [status, setStatus] = useState(ticket.status);
    const [priority, setPriority] = useState(ticket.priority);
    const [assignee, setAssignee] = useState<string>(ticket.assignee_id?.toString() ?? '');
    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);

    const saveStatus = (value: string) => {
        setStatus(value);
        setBusy('status');
        router.put(`/customer-support/${ticket.id}/status`, { status: value },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const savePriority = (value: string) => {
        setPriority(value);
        setBusy('priority');
        router.put(`/customer-support/${ticket.id}/priority`, { priority: value },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const saveAssignee = (value: string) => {
        setAssignee(value);
        setBusy('assignee');
        router.put(`/customer-support/${ticket.id}/assign`,
            { assigned_admin_id: value ? Number(value) : null },
            { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const sendReply = () => {
        if (!reply.trim()) {
            toastError('Write a reply before sending.', 'Empty message');
            return;
        }
        setBusy('reply');
        router.put(`/customer-support/${ticket.id}/reply`, { body: reply },
            {
                preserveScroll: true,
                onSuccess: () => setReply(''),
                onFinish: () => setBusy(null),
            });
    };

    return (
        <AppLayout>
            <Head title={`Ticket ${ticket.ticket_no}`} />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Link
                    href="/customer-support"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft size={14} />
                    Back to tickets
                </Link>

                {/* Header card */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs text-muted-foreground">
                                        {ticket.ticket_no}
                                    </span>
                                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityTone(priority)}`}>
                                        {priority}
                                    </span>
                                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(status)}`}>
                                        {status}
                                    </span>
                                </div>
                                <h1 className="mt-2 text-xl font-bold tracking-tight">
                                    {ticket.subject}
                                </h1>
                                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1">
                                        <UserIcon size={11} />
                                        {ticket.customer_name ?? '—'}
                                    </span>
                                    {ticket.customer_email && (
                                        <span className="inline-flex items-center gap-1">
                                            <Mail size={11} />
                                            {ticket.customer_email}
                                        </span>
                                    )}
                                    {ticket.customer_phone && (
                                        <span className="inline-flex items-center gap-1">
                                            <Phone size={11} />
                                            {ticket.customer_phone}
                                        </span>
                                    )}
                                    <span className="inline-flex items-center gap-1">
                                        <Clock size={11} />
                                        {fmtDateTime(ticket.created_at)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Conversation */}
                    <div className="space-y-4 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Conversation</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Original message */}
                                <div className="flex gap-3">
                                    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-sky-200 text-xs font-bold text-sky-700 dark:from-sky-950/60 dark:to-sky-900/40 dark:text-sky-400">
                                        {(ticket.customer_name ?? '?').charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex-1 rounded-lg border bg-muted/30 p-4">
                                        <div className="mb-1 flex items-center justify-between">
                                            <span className="text-sm font-semibold">{ticket.customer_name ?? 'Customer'}</span>
                                            <span className="text-[11px] text-muted-foreground">{fmtDateTime(ticket.created_at)}</span>
                                        </div>
                                        <div className="whitespace-pre-wrap text-sm text-foreground/90">
                                            {ticket.body}
                                        </div>
                                    </div>
                                </div>

                                {/* Replies placeholder */}
                                <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                                    <MessageSquare size={16} className="mx-auto mb-1 opacity-50" />
                                    Replies will appear here once threaded messaging is wired up.
                                </div>
                            </CardContent>
                        </Card>

                        {/* Reply composer */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Reply to customer</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <textarea
                                    value={reply}
                                    onChange={(e) => setReply(e.target.value)}
                                    rows={5}
                                    maxLength={5000}
                                    placeholder="Type your response…"
                                    className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                />
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-muted-foreground">
                                        {reply.length} / 5000
                                    </span>
                                    <button
                                        type="button"
                                        onClick={sendReply}
                                        disabled={busy === 'reply' || !reply.trim()}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                        {busy === 'reply' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                        Send reply
                                    </button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar — controls */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Ticket controls</CardTitle>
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
                                                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium capitalize transition-colors ${
                                                    status === s
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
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
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-border bg-background hover:bg-muted'
                                                }`}
                                            >
                                                {p === 'urgent' && <AlertTriangle size={11} />}
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Assignee */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Assign to
                                    </label>
                                    <select
                                        value={assignee}
                                        onChange={(e) => saveAssignee(e.target.value)}
                                        disabled={busy === 'assignee'}
                                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                                    >
                                        <option value="">— Unassigned —</option>
                                        {admins.map((a) => (
                                            <option key={a.id} value={a.id}>
                                                {a.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {ticket.assignee_name && (
                                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                                        <UserCheck size={12} />
                                        Assigned to <strong>{ticket.assignee_name}</strong>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Customer</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex items-center gap-2">
                                    <UserIcon size={12} className="text-muted-foreground" />
                                    <span className="font-medium">{ticket.customer_name ?? '—'}</span>
                                </div>
                                {ticket.customer_email && (
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <Mail size={12} />
                                        <span>{ticket.customer_email}</span>
                                    </div>
                                )}
                                {ticket.customer_phone && (
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <Phone size={12} />
                                        <span>{ticket.customer_phone}</span>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}