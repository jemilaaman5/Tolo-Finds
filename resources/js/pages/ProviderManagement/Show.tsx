import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    Trash2,
    Mail,
    FileText,
    ExternalLink,
    ShieldCheck,
    AlertTriangle,
} from 'lucide-react';
import Swal from 'sweetalert2';

type ProviderStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

interface ProviderDocument {
    id: number;
    type: string;
    original_name: string;
    mime_type: string;
    size: number;
    status: 'pending' | 'approved' | 'rejected';
    preview_url: string;
}

interface AdminProvider {
    id: number;
    status: ProviderStatus;
    rejection_reason: string | null;
    user: { id: number; name: string; email: string } | null;
    id_type: string | null;
    id_number: string | null;
    date_of_birth: string | null;
    gender: string | null;
    address_line: string | null;
    sub_city: string | null;
    woreda: string | null;
    city: string | null;
    service: { id: number; title: string; slug: string } | null;
    years_of_experience: string | null;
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
    payment_methods: {
        id: number;
        method: string;
        account_name: string;
        account_number: string;
        bank_name: string | null;
        is_primary: boolean;
    }[];
    documents: ProviderDocument[];
    consents: {
        terms: boolean;
        privacy: boolean;
        guidelines: boolean;
        commission: boolean;
        wallet_threshold: boolean;
        background_check: boolean;
    };
    submitted_at: string | null;
    approved_at: string | null;
    created_at: string;
}

interface Props {
    provider: AdminProvider;
}

export default function ProviderManagementShow({ provider }: Props) {
    const approve = async () => {
        const result = await Swal.fire({
            title: 'Approve this provider?',
            html: `<p class="text-sm"><b>${provider.user?.name}</b> will be able to receive bookings.</p>`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, approve',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#16a34a',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.post(`/provider-management/${provider.id}/approve`, {}, {
            preserveScroll: true,
            onSuccess: () =>
                Swal.fire({
                    icon: 'success',
                    title: 'Approved!',
                    confirmButtonColor: '#16a34a',
                    timer: 1800,
                    timerProgressBar: true,
                }),
        });
    };

    const reject = async () => {
        const { value: reason } = await Swal.fire({
            title: 'Reject application',
            html: `<p class="text-sm mb-3">Explain why this application is being rejected. This is visible to the provider.</p>`,
            input: 'textarea',
            inputPlaceholder: 'e.g. The uploaded ID is not readable. Please re-upload a clear photo.',
            inputAttributes: { rows: '5' },
            showCancelButton: true,
            confirmButtonText: 'Reject application',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
            inputValidator: (v) => {
                if (!v || v.trim().length < 10) {
                    return 'Please write at least 10 characters.';
                }
                return null;
            },
        });

        if (!reason) return;

        router.post(
            `/provider-management/${provider.id}/reject`,
            { rejection_reason: reason },
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Rejected',
                        confirmButtonColor: '#16a34a',
                        timer: 1800,
                        timerProgressBar: true,
                    }),
            },
        );
    };

    const destroy = async () => {
        const result = await Swal.fire({
            title: 'Delete this provider?',
            html: `<p class="text-sm">This permanently removes <b>${provider.user?.name}</b> and all their documents.</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            confirmButtonColor: '#dc2626',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.delete(`/provider-management/${provider.id}`, {
            onSuccess: () =>
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted',
                    timer: 1500,
                    showConfirmButton: false,
                }),
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Provider Management', href: '/provider-management' },
                { title: provider.user?.name ?? `#${provider.id}`, href: '#' },
            ]}
        >
            <Head title={`Provider: ${provider.user?.name ?? provider.id}`} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                {/* Top bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/provider-management">
                            <Button variant="ghost" size="sm">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-semibold">
                                {provider.user?.name ?? '—'}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {provider.user?.email}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {provider.status !== 'approved' && (
                            <Button
                                onClick={approve}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Approve
                            </Button>
                        )}
                        {provider.status !== 'rejected' && (
                            <Button
                                variant="outline"
                                onClick={reject}
                                className="text-red-600 hover:text-red-700"
                            >
                                <XCircle className="mr-2 h-4 w-4" />
                                Reject
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            className="text-red-500 hover:text-red-700"
                            onClick={destroy}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Status strip */}
                <div className="flex items-center gap-3 rounded-lg border p-4">
                    <StatusBadge status={provider.status} />
                    {provider.submitted_at && (
                        <span className="text-xs text-muted-foreground">
                            Submitted {formatDate(provider.submitted_at)}
                        </span>
                    )}
                    {provider.approved_at && (
                        <span className="text-xs text-green-600">
                            Approved {formatDate(provider.approved_at)}
                        </span>
                    )}
                </div>

                {/* Rejection banner */}
                {provider.rejection_reason && (
                    <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                                Rejection reason
                            </p>
                            <p className="mt-1 text-sm text-red-700/80 dark:text-red-400/80">
                                {provider.rejection_reason}
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid gap-6 md:grid-cols-3">
                    {/* Left: details */}
                    <div className="space-y-6 md:col-span-2">
                        <Card title="Identity">
                            <Row label="ID Type" value={provider.id_type} />
                            <Row label="ID Number" value={provider.id_number} />
                            <Row label="Date of Birth" value={provider.date_of_birth} />
                            <Row label="Gender" value={provider.gender} />
                            <Row
                                label="Address"
                                value={`${provider.address_line ?? ''}, ${provider.sub_city ?? ''}, ${provider.woreda ?? ''}, ${provider.city ?? ''}`}
                            />
                        </Card>

                        <Card title="Service">
                            <Row
                                label="Service"
                                value={provider.service?.title ?? '—'}
                            />
                            <Row
                                label="Experience"
                                value={provider.years_of_experience}
                            />
                            <Row
                                label="Languages"
                                value={provider.languages_spoken?.join(', ') || '—'}
                            />
                            <Row
                                label="Brings own tools"
                                value={provider.tools_available ? 'Yes' : 'No'}
                            />
                            <Row
                                label="Travels outside sub-city"
                                value={provider.travel_ready ? 'Yes' : 'No'}
                            />
                            <div className="py-2">
                                <p className="text-xs text-muted-foreground">Bio</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm">
                                    {provider.bio || '—'}
                                </p>
                            </div>
                        </Card>

                        <Card title="Area & Hours">
                            <Row
                                label="Service Radius"
                                value={
                                    provider.service_radius_km
                                        ? `${provider.service_radius_km} km`
                                        : '—'
                                }
                            />
                            <Row
                                label="Working Days"
                                value={provider.working_days?.join(', ') || '—'}
                            />
                            <Row
                                label="Hours"
                                value={
                                    provider.working_hours_start &&
                                    provider.working_hours_end
                                        ? `${provider.working_hours_start} – ${provider.working_hours_end}`
                                        : '—'
                                }
                            />
                            <Row
                                label="Instant Bookings"
                                value={
                                    provider.accepts_instant_bookings ? 'Yes' : 'No'
                                }
                            />
                            <Row
                                label="Max jobs/day"
                                value={provider.max_jobs_per_day ?? '—'}
                            />
                        </Card>

                        <Card title="Pricing">
                            <Row
                                label="Model"
                                value={provider.pricing_model ?? '—'}
                            />
                            {provider.hourly_rate !== null && (
                                <Row
                                    label="Hourly Rate"
                                    value={`${provider.hourly_rate} ETB`}
                                />
                            )}
                            {provider.minimum_job_price !== null && (
                                <Row
                                    label="Starting Price"
                                    value={`${provider.minimum_job_price} ETB`}
                                />
                            )}
                        </Card>

                        <Card title="Payment Methods">
                            {provider.payment_methods.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No payment methods on file.
                                </p>
                            ) : (
                                provider.payment_methods.map((pm) => (
                                    <div
                                        key={pm.id}
                                        className="border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-semibold capitalize">
                                                {pm.method}
                                            </p>
                                            {pm.is_primary && (
                                                <span className="rounded bg-green-100 px-2 py-0.5 text-[10px] font-medium uppercase text-green-800">
                                                    Primary
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-sm">
                                            {pm.account_name} — {pm.account_number}
                                        </p>
                                        {pm.bank_name && (
                                            <p className="text-xs text-muted-foreground">
                                                {pm.bank_name}
                                            </p>
                                        )}
                                    </div>
                                ))
                            )}
                        </Card>
                    </div>

                    {/* Right: documents + consents */}
                    <div className="space-y-6">
                        <Card title="Uploaded Documents">
                            {provider.documents.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No documents uploaded.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {provider.documents.map((d) => (
                                        <a
                                            key={d.id}
                                            href={d.preview_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-3 rounded-lg border border-border p-3 transition hover:bg-accent"
                                        >
                                            <FileText className="h-5 w-5 shrink-0 text-primary" />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {d.original_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {labelForDocType(d.type)} ·{' '}
                                                    {formatBytes(d.size)}
                                                </p>
                                            </div>
                                            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        </a>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card title="Consents">
                            <ConsentRow
                                label="Terms of Service"
                                ok={provider.consents.terms}
                            />
                            <ConsentRow
                                label="Privacy Policy"
                                ok={provider.consents.privacy}
                            />
                            <ConsentRow
                                label="Provider Guidelines"
                                ok={provider.consents.guidelines}
                            />
                            <ConsentRow
                                label="Commission agreement"
                                ok={provider.consents.commission}
                            />
                            <ConsentRow
                                label="Wallet threshold"
                                ok={provider.consents.wallet_threshold}
                            />
                            <ConsentRow
                                label="Background check"
                                ok={provider.consents.background_check}
                            />
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

/* ─── helpers ─── */

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {title}
            </h2>
            <div className="space-y-1">{children}</div>
        </div>
    );
}

function Row({
    label,
    value,
}: {
    label: string;
    value: string | number | null | undefined;
}) {
    return (
        <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
            <span className="shrink-0 text-muted-foreground">{label}</span>
            <span className="break-words text-right font-medium">
                {value ?? '—'}
            </span>
        </div>
    );
}

function ConsentRow({ label, ok }: { label: string; ok: boolean }) {
    return (
        <div className="flex items-center justify-between py-1.5 text-sm">
            <span className="text-muted-foreground">{label}</span>
            {ok ? (
                <span className="inline-flex items-center gap-1 text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    Accepted
                </span>
            ) : (
                <span className="inline-flex items-center gap-1 text-red-500">
                    <XCircle className="h-4 w-4" />
                    Not accepted
                </span>
            )}
        </div>
    );
}

function StatusBadge({ status }: { status: ProviderStatus }) {
    const map: Record<ProviderStatus, { label: string; cls: string }> = {
        pending:      { label: 'Pending',      cls: 'bg-yellow-100 text-yellow-800' },
        under_review: { label: 'Under Review', cls: 'bg-blue-100 text-blue-800' },
        approved:     { label: 'Approved',     cls: 'bg-green-100 text-green-800' },
        rejected:     { label: 'Rejected',     cls: 'bg-red-100 text-red-800' },
    };
    const cfg = map[status] ?? map.pending;
    return (
        <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${cfg.cls}`}
        >
            {cfg.label}
        </span>
    );
}

function formatDate(iso: string) {
    return new Date(iso).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function labelForDocType(type: string) {
    return (
        {
            id_front: 'ID Front',
            id_back: 'ID Back',
            selfie_with_id: 'Selfie with ID',
            certification: 'Certification',
            portfolio_image: 'Portfolio',
            police_clearance: 'Police Clearance',
            trade_license: 'Trade License',
            insurance_proof: 'Insurance',
            business_registry: 'Business Registry',
        }[type] ?? type
    );
}