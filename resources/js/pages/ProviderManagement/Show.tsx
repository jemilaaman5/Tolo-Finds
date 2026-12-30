import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Loader2,
    CheckCircle2,
    XCircle,
    ExternalLink,
    FileText,
    User as UserIcon,
    Mail,
    Phone,
    MapPin,
    Briefcase,
    Calendar,
    Wallet,
    ShieldCheck,
    AlertTriangle,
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

const promptReason = async (title: string) => {
    const res = await Swal.fire({
        ...swalBase,
        icon: 'warning',
        title,
        input: 'textarea',
        inputPlaceholder: 'Reason (5–2000 characters)…',
        inputAttributes: { maxlength: '2000' },
        showCancelButton: true,
        confirmButtonText: 'Yes, reject',
        cancelButtonText: 'Cancel',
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
    if (flash.success) toastSuccess(flash.success);
    else if (flash.error) toastError(flash.error);
};

/* ════════════════════════════════════════════════
 |  Types
 * ════════════════════════════════════════════════ */

interface Doc {
    id: number;
    type: string;
    original_name: string | null;
    mime_type: string | null;
    size_bytes: number | null;
    size_human: string;
    status: string;
    review_notes: string | null;
    preview_url: string;
}

interface Provider {
    id: number;
    status: string;
    rejection_reason: string | null;

    id_type: string | null;
    id_number: string | null;
    date_of_birth: string | null;
    gender: string | null;
    address_line: string | null;
    sub_city: string | null;
    woreda: string | null;
    city: string | null;

    years_of_experience: string | number | null;
    bio: string | null;
    languages_spoken: string[];
    tools_available: boolean;
    travel_ready: boolean;

    service_radius_km: number | null;
    working_days: string[];
    working_hours_start: string | null;
    working_hours_end: string | null;
    accepts_instant_bookings: boolean;
    max_jobs_per_day: number | null;

    pricing_model: string | null;
    hourly_rate: number | null;
    minimum_job_price: number | null;

    user_id?: number | null;
    user_name?: string | null;
    user_email?: string | null;
    user_phone?: string | null;
    user_avatar_emoji?: string | null;

    submitted_at: string | null;
    approved_at: string | null;
    created_at: string | null;

    documents: Doc[];
}

interface Props { provider: Provider }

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
    if (k === 'approved')     return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    if (k === 'rejected')     return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    if (k === 'under_review') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
};

/* ════════════════════════════════════════════════
 |  Main
 * ════════════════════════════════════════════════ */

export default function ProviderManagementShow({ provider }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;

    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => { handleFlash(flash); }, [flash]);

    const canApprove = ['pending', 'under_review'].includes(provider.status);
    const canReject  = ['pending', 'under_review'].includes(provider.status);

    const approve = () => {
        confirmAction({
            title: 'Approve this provider?',
            message: `${provider.user_name ?? 'This provider'} will be able to receive bookings.`,
            confirmText: 'Yes, approve',
        }).then((res) => {
            if (!res.isConfirmed) return;
            setBusy('approve');
            router.put(`/provider-management/${provider.id}/approve`, {},
                { preserveScroll: true, onFinish: () => setBusy(null) });
        });
    };

    const reject = () => {
        promptReason('Reject this application?').then(({ confirmed, reason }) => {
            if (!confirmed) return;
            if (reason.trim().length < 5) {
                toastError('Please provide a reason (min 5 characters).');
                return;
            }
            setBusy('reject');
            router.put(`/provider-management/${provider.id}/reject`, { reason },
                { preserveScroll: true, onFinish: () => setBusy(null) });
        });
    };

    return (
        <AppLayout>
            <Head title={`Provider #${provider.id}`} />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Link
                    href="/provider-management"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft size={14} />
                    Back to providers
                </Link>

                {/* Header */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-4">
                                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-200 text-2xl font-bold text-emerald-700 dark:from-emerald-950/60 dark:to-emerald-900/40 dark:text-emerald-400">
                                    {provider.user_avatar_emoji ?? (provider.user_name ?? '?').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold tracking-tight">
                                        {provider.user_name ?? 'Provider'}
                                    </h1>
                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                        {provider.user_email && (
                                            <span className="inline-flex items-center gap-1">
                                                <Mail size={11} />
                                                {provider.user_email}
                                            </span>
                                        )}
                                        {provider.user_phone && (
                                            <span className="inline-flex items-center gap-1">
                                                <Phone size={11} />
                                                {provider.user_phone}
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(provider.status)}`}>
                                            {provider.status.replace('_', ' ')}
                                        </span>
                                        {provider.submitted_at && (
                                            <span className="text-[11px] text-muted-foreground">
                                                Submitted {fmtDateTime(provider.submitted_at)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {canApprove && (
                                    <button
                                        type="button"
                                        onClick={approve}
                                        disabled={busy === 'approve'}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                    >
                                        {busy === 'approve' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                        Approve
                                    </button>
                                )}
                                {canReject && (
                                    <button
                                        type="button"
                                        onClick={reject}
                                        disabled={busy === 'reject'}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                                    >
                                        {busy === 'reject' ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                                        Reject
                                    </button>
                                )}
                            </div>
                        </div>

                        {provider.rejection_reason && (
                            <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                                <div>
                                    <strong>Rejection reason:</strong> {provider.rejection_reason}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left — documents + profile */}
                    <div className="space-y-4 lg:col-span-2">
                        {/* Documents */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <FileText size={14} />
                                    Uploaded documents ({provider.documents.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {provider.documents.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">
                                        No documents uploaded.
                                    </p>
                                ) : (
                                    <ul className="divide-y divide-border">
                                        {provider.documents.map((d) => (
                                            <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="truncate font-medium">
                                                            {d.original_name ?? d.type}
                                                        </span>
                                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone(d.status)}`}>
                                                            {d.status}
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {d.type} · {d.size_human}
                                                    </div>
                                                </div>
                                                <a
                                                    href={d.preview_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted"
                                                >
                                                    <ExternalLink size={12} />
                                                    Preview
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        {/* Bio */}
                        {provider.bio && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">About</CardTitle>
                                </CardHeader>
                                <CardContent className="whitespace-pre-wrap text-sm text-foreground/90">
                                    {provider.bio}
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right — info cards */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <UserIcon size={14} />
                                    Identity
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <Row label="Type" value={provider.id_type ?? '—'} />
                                <Row label="Number" value={provider.id_number ?? '—'} />
                                <Row label="Date of birth" value={provider.date_of_birth ?? '—'} />
                                <Row label="Gender" value={provider.gender ?? '—'} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <MapPin size={14} />
                                    Address
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <Row label="Line" value={provider.address_line ?? '—'} />
                                <Row label="Sub-city" value={provider.sub_city ?? '—'} />
                                <Row label="Woreda" value={provider.woreda ?? '—'} />
                                <Row label="City" value={provider.city ?? '—'} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <Briefcase size={14} />
                                    Experience
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <Row label="Years" value={provider.years_of_experience ?? '—'} />
                                <Row label="Languages" value={provider.languages_spoken.join(', ') || '—'} />
                                <Row label="Tools" value={provider.tools_available ? 'Yes' : 'No'} />
                                <Row label="Travel ready" value={provider.travel_ready ? 'Yes' : 'No'} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <Wallet size={14} />
                                    Pricing
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <Row label="Model" value={provider.pricing_model ?? '—'} />
                                <Row label="Hourly rate" value={provider.hourly_rate ? `ETB ${provider.hourly_rate}` : '—'} />
                                <Row label="Min price" value={provider.minimum_job_price ? `ETB ${provider.minimum_job_price}` : '—'} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-sm">
                                    <Calendar size={14} />
                                    Availability
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <Row label="Days" value={(provider.working_days ?? []).join(', ') || '—'} />
                                <Row label="Hours" value={`${provider.working_hours_start ?? '—'} – ${provider.working_hours_end ?? '—'}`} />
                                <Row label="Radius" value={provider.service_radius_km ? `${provider.service_radius_km} km` : '—'} />
                                <Row label="Instant booking" value={provider.accepts_instant_bookings ? 'Yes' : 'No'} />
                                <Row label="Max / day" value={provider.max_jobs_per_day ?? '—'} />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

/* ════════════════════════════════════════════════
 |  Small helper
 * ════════════════════════════════════════════════ */

function Row({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="truncate font-medium text-right">{value}</span>
        </div>
    );
}