import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Send, Loader2, LifeBuoy, AlertCircle } from 'lucide-react';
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

const toastError = (message: string, title = 'Check your input') =>
    Swal.fire({
        ...swalBase,
        icon: 'error',
        title,
        text: message,
        confirmButtonText: 'Got it',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = '#e11d48';
        },
    });

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface PriorityOption { value: string; label: string }

interface Props {
    priorities: PriorityOption[];
}

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function MyTicketsCreate({ priorities }: Props) {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [priority, setPriority] = useState('normal');
    const [busy, setBusy] = useState(false);

    const goBack = () => {
        router.visit('/my-tickets', { preserveScroll: false });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (subject.trim().length < 4) {
            toastError('Subject must be at least 4 characters.');
            return;
        }
        if (body.trim().length < 10) {
            toastError('Please describe your issue in at least 10 characters.');
            return;
        }

        setBusy(true);
        router.post(
            '/my-tickets',
            { subject, body, priority },
            { onFinish: () => setBusy(false) },
        );
    };

    return (
        <AppLayout>
            <Head title="New Support Ticket" />

            {/* Full-width wrapper — the inner grid controls content width */}
            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Back link — uses router.visit so it always works */}
                <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft size={14} />
                    Back to tickets
                </button>

                {/* Header */}
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                        <LifeBuoy size={11} />
                        Help Center
                    </div>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight">
                        Create a Support Ticket
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Tell us what's going on. We typically respond within a few hours.
                    </p>
                </div>

                {/* Form — main column capped, side column for tips on wide screens */}
                <form onSubmit={submit}>
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                        {/* Main card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm">Ticket details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                {/* Subject */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Subject
                                    </label>
                                    <input
                                        type="text"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        maxLength={180}
                                        required
                                        placeholder="Brief summary of the issue…"
                                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                        {subject.length} / 180
                                    </p>
                                </div>

                                {/* Priority */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Priority
                                    </label>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {priorities.map((p) => {
                                            const selected = priority === p.value;
                                            const tone =
                                                p.value === 'urgent' ? 'text-rose-700 dark:text-rose-400'
                                                : p.value === 'high' ? 'text-orange-700 dark:text-orange-400'
                                                : p.value === 'normal' ? 'text-sky-700 dark:text-sky-400'
                                                : 'text-muted-foreground';
                                            return (
                                                <button
                                                    key={p.value}
                                                    type="button"
                                                    onClick={() => setPriority(p.value)}
                                                    className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-all ${
                                                        selected
                                                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20 dark:bg-emerald-950/30'
                                                            : 'border-border bg-background hover:bg-muted'
                                                    }`}
                                                >
                                                    <span
                                                        className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                                                            selected ? 'border-emerald-600' : 'border-muted-foreground/40'
                                                        }`}
                                                    >
                                                        {selected && (
                                                            <span className="h-2 w-2 rounded-full bg-emerald-600" />
                                                        )}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className={`text-sm font-semibold capitalize ${tone}`}>
                                                            {p.value}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {p.label.split('—')[1]?.trim() ?? p.label}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Body */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Description
                                    </label>
                                    <textarea
                                        value={body}
                                        onChange={(e) => setBody(e.target.value)}
                                        rows={10}
                                        maxLength={5000}
                                        required
                                        placeholder="Please describe what happened, what you expected, and any relevant details…"
                                        className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                        {body.length} / 5000
                                    </p>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-5">
                                    <button
                                        type="button"
                                        onClick={goBack}
                                        className="inline-flex h-10 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={busy}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                    >
                                        {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                        {busy ? 'Submitting…' : 'Submit ticket'}
                                    </button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Sidebar — tips card, only shows on lg+ */}
                        <aside className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">Tips for faster help</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-xs text-muted-foreground">
                                    <TipRow
                                        icon={<AlertCircle size={14} />}
                                        title="Be specific"
                                        body="Mention order numbers, dates, and provider names."
                                    />
                                    <TipRow
                                        icon={<AlertCircle size={14} />}
                                        title="One issue per ticket"
                                        body="Keep separate problems in separate tickets."
                                    />
                                    <TipRow
                                        icon={<AlertCircle size={14} />}
                                        title="Check spam"
                                        body="Responses come from notifications — check your email settings."
                                    />
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">Response times</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-xs">
                                    <Row label="Urgent" value="< 1 hour" tone="text-rose-600" />
                                    <Row label="High" value="< 4 hours" tone="text-orange-600" />
                                    <Row label="Normal" value="< 24 hours" tone="text-sky-600" />
                                    <Row label="Low" value="2–3 days" tone="text-muted-foreground" />
                                </CardContent>
                            </Card>
                        </aside>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helpers
 * ════════════════════════════════════════════════ */

function TipRow({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
    return (
        <div className="flex gap-2.5">
            <span className="mt-0.5 flex-shrink-0 text-emerald-600">{icon}</span>
            <div>
                <div className="text-xs font-semibold text-foreground">{title}</div>
                <div className="text-[11px] text-muted-foreground">{body}</div>
            </div>
        </div>
    );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{label}</span>
            <span className={`font-semibold ${tone ?? ''}`}>{value}</span>
        </div>
    );
}