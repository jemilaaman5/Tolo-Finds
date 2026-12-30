import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Save, UserCog, XCircle, Loader2 } from 'lucide-react';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

/* ════════════════════════════════════════════════
 |  SweetAlert2 — inline helper
 * ════════════════════════════════════════════════ */

const palette = {
    primary: '#059669',
    danger:  '#e11d48',
    warning: '#f59e0b',
};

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
    Swal.fire({
        ...swalBase,
        icon: 'success',
        title,
        text: message,
        timer: 2200,
        timerProgressBar: true,
        showConfirmButton: false,
    });

const toastError = (message: string, title = 'Something went wrong') =>
    Swal.fire({
        ...swalBase,
        icon: 'error',
        title,
        text: message,
        confirmButtonText: 'OK',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = palette.danger;
        },
    });

const toastWarning = (message: string, title = 'Heads up') =>
    Swal.fire({
        ...swalBase,
        icon: 'warning',
        title,
        text: message,
        confirmButtonText: 'Got it',
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = palette.warning;
        },
    });

const confirmAction = ({
    title,
    message,
    confirmText = 'Yes, continue',
    cancelText = 'Cancel',
    danger = false,
}: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
}) =>
    Swal.fire({
        ...swalBase,
        icon: danger ? 'warning' : 'question',
        title,
        text: message,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        reverseButtons: true,
        focusCancel: true,
        didOpen: (el) => {
            const c = el.querySelector<HTMLButtonElement>('.swal2-confirm');
            if (c) c.style.background = danger ? palette.danger : palette.primary;
        },
    });

const handleFlash = (flash?: {
    success?: string;
    error?: string;
    warning?: string;
    info?: string;
}) => {
    if (!flash) return;
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
    else if (flash.warning) toastWarning(flash.warning);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface StatusLog {
    id: number;
    status: string;
    note: string | null;
    created_at: string | null;
}

interface Job {
    id: number;
    service_name: string;
    status: string;
    price_etb: number;
    top_up_paid: boolean;
    created_at: string | null;
    updated_at: string | null;
    customer_name?: string | null;
    customer_phone?: string | null;
    provider_name?: string | null;
    provider_phone?: string | null;
    address?: string | null;
    notes?: string | null;
    commission: number;
    commission_pct: number;
    status_logs: StatusLog[];
}

interface Provider {
    id: number;
    name: string;
    phone: string | null;
}

interface Props {
    job: Job;
    providers: Provider[];
}

/* ════════════════════════════════════════════════
 |  Formatters
 * ════════════════════════════════════════════════ */

const fmtETB = (n: number) =>
    `ETB ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

const fmtDateTime = (v: string | null) => {
    if (!v) return '—';
    return new Date(v).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

const statusOptions = [
    'pending', 'assigned', 'in_progress', 'completed',
    'cancelled', 'no_response', 'refunded',
];

/* ════════════════════════════════════════════════
 |  Small components
 * ════════════════════════════════════════════════ */

function DetailRow({
    label, value, valueClass = '',
}: {
    label: string;
    value: React.ReactNode;
    valueClass?: string;
}) {
    return (
        <div className="flex items-start justify-between gap-6 py-2">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className={`text-right text-sm font-medium ${valueClass}`}>{value}</span>
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Status history — paginated (client-side)
 * ════════════════════════════════════════════════ */

const HISTORY_PER_PAGE = 10;

const statusTone = (s: string) => {
    const k = s.toLowerCase().replace(/\s+/g, '_');
    if (k === 'completed') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (['cancelled', 'no_response', 'refunded'].includes(k)) return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (['pending', 'assigned', 'confirmed'].includes(k)) return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    if (['in_progress', 'on_way', 'arrived'].includes(k)) return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
    return 'bg-muted text-muted-foreground';
};

function StatusHistory({ logs }: { logs: StatusLog[] }) {
    // Newest first
    const ordered = React.useMemo(() => [...logs].reverse(), [logs]);
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(ordered.length / HISTORY_PER_PAGE));
    const current = Math.min(page, totalPages);
    const start = (current - 1) * HISTORY_PER_PAGE;
    const slice = ordered.slice(start, start + HISTORY_PER_PAGE);

    useEffect(() => {
        setPage(1);
    }, [logs.length]);

    if (ordered.length === 0) {
        return (
            <p className="py-6 text-center text-sm text-muted-foreground">
                No status history yet.
            </p>
        );
    }

    const goto = (p: number) => {
        const next = Math.min(Math.max(1, p), totalPages);
        if (next !== current) setPage(next);
    };

    return (
        <div>
            <ul className="divide-y divide-border">
                {slice.map((log) => (
                    <li
                        key={log.id}
                        className="flex items-center justify-between gap-4 py-3"
                    >
                        <div className="flex items-center gap-3">
                            <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusTone(
                                    log.status,
                                )}`}
                            >
                                {log.status.replace(/_/g, ' ')}
                            </span>
                            <span className="text-sm text-muted-foreground">
                                {log.note ?? '—'}
                            </span>
                        </div>
                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                            {fmtDateTime(log.created_at)}
                        </span>
                    </li>
                ))}
            </ul>

            {totalPages > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <div className="text-xs text-muted-foreground">
                        Showing {start + 1}–{Math.min(start + HISTORY_PER_PAGE, ordered.length)} of {ordered.length}
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => goto(current - 1)}
                            disabled={current === 1}
                            className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            ‹ Prev
                        </button>

                        {Array.from({ length: totalPages }).map((_, i) => {
                            const p = i + 1;
                            const show =
                                p === 1 ||
                                p === totalPages ||
                                Math.abs(p - current) <= 1;

                            if (!show) {
                                if (p === 2 || p === totalPages - 1) {
                                    return (
                                        <span
                                            key={p}
                                            className="px-1 text-xs text-muted-foreground"
                                        >
                                            …
                                        </span>
                                    );
                                }
                                return null;
                            }

                            return (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => goto(p)}
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs font-medium transition-colors ${
                                        p === current
                                            ? 'border-emerald-600 bg-emerald-600 text-white'
                                            : 'border-border bg-background hover:bg-muted'
                                    }`}
                                >
                                    {p}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            onClick={() => goto(current + 1)}
                            disabled={current === totalPages}
                            className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next ›
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ════════════════════════════════════════════════
 |  Main component
 * ════════════════════════════════════════════════ */

export default function AllJobsShow({ job, providers }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string; warning?: string; info?: string };
    }>().props;

    const [status, setStatus] = useState(job.status);
    const [providerId, setProviderId] = useState<string>('');
    const [saving, setSaving] = useState(false);
    const [reassigning, setReassigning] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        handleFlash(flash);
    }, [flash]);

    const saveStatus = () => {
        if (status === job.status) {
            toastError('Pick a different status before saving.', 'No change');
            return;
        }
        confirmAction({
            title: 'Update status?',
            message: `Change status from "${job.status.replace(/_/g, ' ')}" to "${status.replace(/_/g, ' ')}".`,
            confirmText: 'Yes, update',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setSaving(true);
            router.put(
                `/all-jobs/${job.id}/status`,
                { status },
                { preserveScroll: true, onFinish: () => setSaving(false) },
            );
        });
    };

    const reassign = () => {
        if (!providerId) {
            toastError('Select a provider first.', 'Missing provider');
            return;
        }
        const p = providers.find((x) => String(x.id) === providerId);
        confirmAction({
            title: 'Reassign provider?',
            message: `Assign this job to ${p?.name ?? 'the selected provider'}? They will be alerted immediately.`,
            confirmText: 'Yes, reassign',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setReassigning(true);
            router.put(
                `/all-jobs/${job.id}/reassign`,
                { provider_user_id: Number(providerId) },
                { preserveScroll: true, onFinish: () => setReassigning(false) },
            );
        });
    };

    const cancelJob = () => {
        confirmAction({
            title: 'Cancel this booking?',
            message: 'The customer will be notified and this cannot be undone.',
            confirmText: 'Yes, cancel it',
            danger: true,
        }).then((res) => {
            if (!res.isConfirmed) return;
            setCancelling(true);
            router.put(
                `/all-jobs/${job.id}/cancel`,
                {},
                { preserveScroll: true, onFinish: () => setCancelling(false) },
            );
        });
    };

    return (
        <AppLayout>
            <Head title={`Job #${job.id}`} />

            <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
                <Link
                    href="/all-jobs"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft size={14} />
                    Back to bookings
                </Link>

                {/* Row 1 — Details + People */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Details</CardTitle>
                        </CardHeader>
                        <CardContent className="divide-y divide-border">
                            <DetailRow
                                label="Booking ID"
                                value={<span className="font-mono text-xs">ORD-{job.id}</span>}
                            />
                            <DetailRow
                                label="Status"
                                value={
                                    <span
                                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusTone(
                                            job.status,
                                        )}`}
                                    >
                                        {job.status.replace(/_/g, ' ')}
                                    </span>
                                }
                            />
                            <DetailRow label="Service" value={job.service_name} />
                            <DetailRow label="Date / Time" value={fmtDateTime(job.created_at)} />
                            <DetailRow label="Price" value={fmtETB(job.price_etb)} />
                            <DetailRow
                                label={`Commission (${job.commission_pct}%)`}
                                value={fmtETB(job.commission)}
                            />
                            <DetailRow
                                label="Payment"
                                value={
                                    <span className={job.top_up_paid ? 'text-emerald-600' : 'text-amber-600'}>
                                        {job.top_up_paid ? 'Paid' : 'Unpaid'}
                                    </span>
                                }
                            />
                            <DetailRow
                                label="Address"
                                value={job.address ?? '—'}
                                valueClass="max-w-[60%] text-xs text-muted-foreground"
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">People</CardTitle>
                        </CardHeader>
                        <CardContent className="divide-y divide-border">
                            <DetailRow label="Customer" value={job.customer_name ?? '—'} />
                            <DetailRow label="Customer phone" value={job.customer_phone ?? '—'} />
                            <DetailRow label="Provider" value={job.provider_name ?? '—'} />
                            <DetailRow label="Provider phone" value={job.provider_phone ?? '—'} />
                        </CardContent>
                    </Card>
                </div>

                {/* Row 2 — Update status + Reassign */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Update status</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex flex-wrap items-center gap-3">
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    className="h-10 flex-1 min-w-[160px] rounded-lg border border-border bg-background px-3 text-sm capitalize outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                >
                                    {statusOptions.map((s) => (
                                        <option key={s} value={s} className="capitalize">
                                            {s.replace(/_/g, ' ')}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={saveStatus}
                                    disabled={saving}
                                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                    {saving ? 'Saving…' : 'Save'}
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={cancelJob}
                                disabled={cancelling}
                                className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                            >
                                {cancelling ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                                {cancelling ? 'Cancelling…' : 'Cancel booking'}
                            </button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Reassign provider</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <select
                                value={providerId}
                                onChange={(e) => setProviderId(e.target.value)}
                                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                            >
                                <option value="">— Select a provider —</option>
                                {providers.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} (#{p.id}){p.phone ? ` · ${p.phone}` : ''}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={reassign}
                                disabled={!providerId || reassigning}
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {reassigning ? <Loader2 size={14} className="animate-spin" /> : <UserCog size={14} />}
                                {reassigning ? 'Reassigning…' : 'Reassign & alert'}
                            </button>
                        </CardContent>
                    </Card>
                </div>

                {/* Row 3 — Status history (paginated) */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Status history
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {job.status_logs.length} entries
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <StatusHistory logs={job.status_logs} />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}