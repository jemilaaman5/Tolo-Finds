import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Clock,
    MessageSquare,
    Loader2,
    Trash2,
    UserCheck,
    Edit3,
    Save,
    X,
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
    priority: string;
    status: string;
    created_at: string | null;
    updated_at: string | null;
    assignee_name?: string | null;
}

interface Props {
    ticket: Ticket;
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

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function MyTicketsShow({ ticket }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [editing, setEditing] = useState(false);
    const [subject, setSubject] = useState(ticket.subject);
    const [body, setBody] = useState(ticket.body);
    const [priority, setPriority] = useState(ticket.priority);
    const [busy, setBusy] = useState(false);

    useEffect(() => { handleFlash(flash); }, [flash]);

    const editable = ['open', 'pending'].includes(ticket.status.toLowerCase());

    const save = () => {
        if (subject.trim().length < 4) return toastError('Subject is too short.');
        if (body.trim().length < 10)   return toastError('Description is too short.');

        setBusy(true);
        router.put(
            `/my-tickets/${ticket.id}`,
            { subject, body, priority },
            {
                preserveScroll: true,
                onSuccess: () => setEditing(false),
                onFinish: () => setBusy(false),
            },
        );
    };

    const withdraw = () => {
        confirmAction({
            title: 'Withdraw this ticket?',
            message: 'This will permanently delete the ticket and its history.',
            confirmText: 'Yes, withdraw',
            danger: true,
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy(true);
            router.delete(`/my-tickets/${ticket.id}`, {
                onFinish: () => setBusy(false),
            });
        });
    };

    return (
        <AppLayout>
            <Head title={`Ticket ${ticket.ticket_no}`} />

            <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Link
                    href="/my-tickets"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft size={14} />
                    Back to my tickets
                </Link>

                {/* Header */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                                {ticket.ticket_no}
                            </span>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityTone(ticket.priority)}`}>
                                {ticket.priority}
                            </span>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(ticket.status)}`}>
                                {ticket.status}
                            </span>
                        </div>

                        {editing ? (
                            <input
                                type="text"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                maxLength={180}
                                className="mt-3 h-10 w-full rounded-lg border border-border bg-background px-3 text-lg font-bold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                            />
                        ) : (
                            <h1 className="mt-2 text-xl font-bold tracking-tight">
                                {ticket.subject}
                            </h1>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <Clock size={11} />
                                Created {fmtDateTime(ticket.created_at)}
                            </span>
                            {ticket.assignee_name && (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                    <UserCheck size={11} />
                                    Handled by {ticket.assignee_name}
                                </span>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Body */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">Your message</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {editing ? (
                            <textarea
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                rows={8}
                                maxLength={5000}
                                className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                            />
                        ) : (
                            <div className="whitespace-pre-wrap text-sm text-foreground/90">
                                {ticket.body}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Reply placeholder */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">Responses</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-xs text-muted-foreground">
                            <MessageSquare size={18} className="mx-auto mb-2 opacity-50" />
                            Our support team will reply here once they pick up your ticket.
                        </div>
                    </CardContent>
                </Card>

                {/* Actions */}
                {editable && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <button
                            type="button"
                            onClick={withdraw}
                            disabled={busy}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                        >
                            <Trash2 size={14} />
                            Withdraw ticket
                        </button>

                        {editing ? (
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditing(false);
                                        setSubject(ticket.subject);
                                        setBody(ticket.body);
                                        setPriority(ticket.priority);
                                    }}
                                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
                                >
                                    <X size={14} />
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={save}
                                    disabled={busy}
                                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                    Save changes
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setEditing(true)}
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                <Edit3 size={14} />
                                Edit ticket
                            </button>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}