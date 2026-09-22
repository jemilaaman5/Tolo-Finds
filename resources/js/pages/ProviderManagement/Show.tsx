import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    Mail,
    FileText,
    ExternalLink,
    ShieldCheck,
    AlertTriangle,
    Clock,
    Building2,
    Calendar,
    CreditCard,
    Languages,
    Briefcase,
    DollarSign,
    MapPin,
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
            onError: (errs) => {
                Swal.fire({
                    icon: 'error',
                    title: 'Cannot approve',
                    text: Object.values(errs)[0] ?? 'Only under-review applications can be approved.',
                });
            },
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
                if (!v || v.trim().length < 10) return 'Please write at least 10 characters.';
                return null;
            },
        });

        if (!reason) return;

        router.post(`/provider-management/${provider.id}/reject`, { rejection_reason: reason }, {
            preserveScroll: true,
            onError: (errs) => {
                Swal.fire({
                    icon: 'error',
                    title: 'Cannot reject',
                    text: Object.values(errs)[0] ?? 'Only pending or under-review applications can be rejected.',
                });
            },
        });
    };

    const canApprove = provider.status === 'under_review';
    const canReject = provider.status === 'pending' || provider.status === 'under_review';

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Provider Management', href: '/provider-management' },
                { title: provider.user?.name ?? `#${provider.id}`, href: '#' },
            ]}
        >
            <Head title={`Provider: ${provider.user?.name ?? provider.id}`} />

            <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
                {/* ─── Header ─── */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                        <Link href="/provider-management">
                            <Button variant="ghost" size="sm" className="mt-1">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                                <h1 className="text-2xl font-semibold break-words">
                                    {provider.user?.name ?? '—'}
                                </h1>
                                <StatusBadge status={provider.status} />
                            </div>
                            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="h-3.5 w-3.5" />
                                {provider.user?.email}
                            </p>
                            {provider.submitted_at && (
                                <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    Submitted {formatDate(provider.submitted_at)}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Action bar */}
                    <div className="flex flex-wrap items-center gap-2">
                        {canApprove && (
                            <Button onClick={approve} className="bg-green-600 hover:bg-green-700">
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Approve
                            </Button>
                        )}
                        {canReject && (
                            <Button
                                variant="outline"
                                onClick={reject}
                                className="text-red-600 hover:text-red-700"
                            >
                                <XCircle className="mr-2 h-4 w-4" />
                                Reject
                            </Button>
                        )}

                        {provider.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-medium text-orange-700 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Awaiting provider resubmission
                            </span>
                        )}

                        {provider.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approved — no further action
                            </span>
                        )}
                    </div>
                </div>

                {/* Rejection banner */}
                {provider.rejection_reason && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                                Rejection reason
                            </p>
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-red-700/80 dark:text-red-400/80">
                                {provider.rejection_reason}
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left column */}
                    <div className="space-y-6 lg:col-span-2">
                        <Card title="Identity" icon={ShieldCheck}>
                            <Row label="ID Type" value={provider.id_type} />
                            <Row label="ID Number" value={provider.id_number} />
                            <Row label="Date of Birth" value={provider.date_of_birth} />
                            <Row label="Gender" value={provider.gender} />
                            <Row
                                label="Address"
                                value={[provider.address_line, provider.sub_city, provider.woreda, provider.city]
                                    .filter(Boolean)
                                    .join(', ') || '—'}
                            />
                        </Card>

                        <Card title="Service" icon={Briefcase}>
                            <Row label="Service" value={provider.service?.title ?? '—'} />
                            <Row label="Experience" value={provider.years_of_experience} />

                            <div className="py-2">
                                <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Languages className="h-3.5 w-3.5" />
                                    Languages
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {provider.languages_spoken.length === 0 ? (
                                        <span className="text-sm">—</span>
                                    ) : (
                                        provider.languages_spoken.map((l) => (
                                            <span
                                                key={l}
                                                className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium"
                                            >
                                                {l}
                                            </span>
                                        ))
                                    )}
                                </div>
                            </div>

                            <Row label="Brings own tools" value={provider.tools_available ? 'Yes' : 'No'} />
                            <Row label="Travels outside sub-city" value={provider.travel_ready ? 'Yes' : 'No'} />

                            {/* Bio — properly wrapping */}
                            <div className="border-t border-border pt-3">
                                <p className="mb-1 text-xs text-muted-foreground">Bio</p>
                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                                    {provider.bio || '—'}
                                </p>
                            </div>
                        </Card>

                        <Card title="Area & Hours" icon={MapPin}>
                            <Row
                                label="Service Radius"
                                value={provider.service_radius_km ? `${provider.service_radius_km} km` : '—'}
                            />
                            <div className="py-2">
                                <p className="mb-1.5 text-xs text-muted-foreground">Working Days</p>
                                <div className="flex flex-wrap gap-1">
                                    {['mon','tue','wed','thu','fri','sat','sun'].map((d) => {
                                        const on = provider.working_days.includes(d);
                                        return (
                                            <span
                                                key={d}
                                                className={`inline-flex h-8 w-10 items-center justify-center rounded-md text-xs font-semibold uppercase ${
                                                    on
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                {d}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                            <Row
                                label="Hours"
                                value={
                                    provider.working_hours_start && provider.working_hours_end
                                        ? `${provider.working_hours_start} – ${provider.working_hours_end}`
                                        : '—'
                                }
                            />
                            <Row label="Instant Bookings" value={provider.accepts_instant_bookings ? 'Yes' : 'No'} />
                            <Row label="Max jobs/day" value={provider.max_jobs_per_day ?? '—'} />
                        </Card>

                        <Card title="Pricing" icon={DollarSign}>
                            <Row label="Model" value={provider.pricing_model ?? '—'} />
                            {provider.hourly_rate !== null && (
                                <Row label="Hourly Rate" value={`${provider.hourly_rate} ETB`} />
                            )}
                            {provider.minimum_job_price !== null && (
                                <Row label="Starting Price" value={`${provider.minimum_job_price} ETB`} />
                            )}
                        </Card>

                        <Card title="Payment Methods" icon={CreditCard}>
                            {provider.payment_methods.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No payment methods on file.</p>
                            ) : (
                                <div className="space-y-3">
                                    {provider.payment_methods.map((pm) => (
                                        <div key={pm.id} className="rounded-lg border border-border p-3">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-semibold capitalize">{pm.method}</p>
                                                {pm.is_primary && (
                                                    <span className="rounded bg-green-100 px-2 py-0.5 text-[10px] font-medium uppercase text-green-800 dark:bg-green-950/60 dark:text-green-300">
                                                        Primary
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 break-words text-sm">
                                                {pm.account_name} — {pm.account_number}
                                            </p>
                                            {pm.bank_name && (
                                                <p className="break-words text-xs text-muted-foreground">
                                                    {pm.bank_name}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Right column */}
                    <div className="space-y-6">
                        <Card title="Uploaded Documents" icon={FileText}>
                            {provider.documents.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No documents uploaded.</p>
                            ) : (
                                <div className="space-y-3">
                                    {provider.documents.map((d) => (
                                        <div
                                            key={d.id}
                                            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition hover:border-primary/50"
                                        >
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                <FileText className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {labelForDocType(d.type)}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {d.original_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatBytes(d.size)}
                                                </p>
                                            </div>
                                            <a
                                                href={d.preview_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-primary transition hover:bg-primary/10"
                                                title="View document"
                                            >
                                                View
                                                <ExternalLink className="h-3 w-3" />
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card title="Consents" icon={ShieldCheck}>
                            <ConsentRow label="Terms of Service" ok={provider.consents.terms} />
                            <ConsentRow label="Privacy Policy" ok={provider.consents.privacy} />
                            <ConsentRow label="Provider Guidelines" ok={provider.consents.guidelines} />
                            <ConsentRow label="Commission agreement" ok={provider.consents.commission} />
                            <ConsentRow label="Wallet threshold" ok={provider.consents.wallet_threshold} />
                            <ConsentRow label="Background check" ok={provider.consents.background_check} />
                        </Card>

                        <Card title="Timeline" icon={Calendar}>
                            <Row label="Created" value={provider.created_at ? formatDate(provider.created_at) : null} />
                            <Row label="Submitted" value={provider.submitted_at ? formatDate(provider.submitted_at) : null} />
                            <Row label="Approved" value={provider.approved_at ? formatDate(provider.approved_at) : null} />
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

/* ─── Reusable pieces ─── */

function Card({
    title,
    icon: Icon,
    children,
}: {
    title: string;
    icon?: React.ComponentType<{ className?: string }>;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {Icon && <Icon className="h-4 w-4" />}
                {title}
            </h2>
            <div className="space-y-1">{children}</div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string | number | null | undefined }) {
    return (
        <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
            <span className="shrink-0 text-muted-foreground">{label}</span>
            <span className="break-words text-right font-medium capitalize">{value ?? '—'}</span>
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
    const map: Record<ProviderStatus, { label: string; cls: string; icon: typeof Clock }> = {
        pending:      { label: 'Pending',      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',         icon: Clock },
        under_review: { label: 'Under Review', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300',             icon: ShieldCheck },
        approved:     { label: 'Approved',     cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300', icon: CheckCircle2 },
        rejected:     { label: 'Rejected',     cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300',             icon: XCircle },
    };
    const cfg = map[status] ?? map.pending;
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${cfg.cls}`}>
            <Icon className="h-3 w-3" />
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