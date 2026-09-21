import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft, Trash2, Building2, AlertTriangle, CheckCircle2, Mail, Phone, MapPin,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import Swal from 'sweetalert2';

type RequestStatus =
    | 'submitted' | 'reviewing' | 'assigned'
    | 'in_progress' | 'completed' | 'cancelled' | 'rejected';
type Urgency = 'low' | 'normal' | 'high' | 'urgent';

interface AdminRequest {
    id: number;
    reference_no: string;
    company_name: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    service: { id: number; title: string } | null;
    service_title: string | null;
    description: string;
    site_address: string | null;
    city: string | null;
    sub_city: string | null;
    preferred_date: string | null;
    preferred_time: string | null;
    urgency: Urgency;
    headcount: number | null;
    estimated_hours: number | null;
    budget_min: number | null;
    budget_max: number | null;
    billing_cycle: string;
    special_requirements: string | null;
    status: RequestStatus;
    provider: { id: number; name: string | null } | null;
    assigned_at: string | null;
    completed_at: string | null;
    cancelled_at: string | null;
    admin_notes: string | null;
    rejection_reason: string | null;
    created_at: string;
}

interface Props {
    request: AdminRequest;
    providers: { id: number; name: string | null; email: string | null; city: string | null }[];
}

const textareaClass =
    'flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export default function ServiceRequestShow({ request, providers }: Props) {
    const [status, setStatus] = useState<RequestStatus>(request.status);
    const [urgency, setUrgency] = useState<Urgency>(request.urgency);
    const [adminNotes, setAdminNotes] = useState(request.admin_notes ?? '');
    const [rejectionReason, setRejectionReason] = useState(request.rejection_reason ?? '');
    const [providerId, setProviderId] = useState<number | ''>(request.provider?.id ?? '');
    const [processing, setProcessing] = useState(false);

    const save: FormEventHandler = (e) => {
        e.preventDefault();
        setProcessing(true);

        router.put(
            `/service-request/${request.id}`,
            {
                status,
                urgency,
                admin_notes: adminNotes,
                rejection_reason: rejectionReason,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Saved',
                        confirmButtonColor: '#16a34a',
                        timer: 1800,
                        timerProgressBar: true,
                    }),
                onError: () =>
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Could not save the request.',
                    }),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const assignProvider = async () => {
        if (!providerId) {
            Swal.fire({
                icon: 'warning',
                title: 'Pick a provider first',
            });
            return;
        }

        const provider = providers.find((p) => p.id === providerId);
        const result = await Swal.fire({
            title: 'Assign this provider?',
            html: `<p class="text-sm"><b>${provider?.name}</b> will be assigned to this request.</p>`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, assign',
            confirmButtonColor: '#16a34a',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.post(
            `/service-request/${request.id}/assign`,
            { provider_id: providerId, admin_notes: adminNotes },
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Assigned!',
                        text: `${provider?.name} has been assigned.`,
                        confirmButtonColor: '#16a34a',
                        timer: 2000,
                        timerProgressBar: true,
                    }),
            },
        );
    };

    const destroy = async () => {
        const result = await Swal.fire({
            title: 'Delete this request?',
            html: `<p class="text-sm">Reference <b>${request.reference_no}</b> will be permanently removed.</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            confirmButtonColor: '#dc2626',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.delete(`/service-request/${request.id}`, {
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
                { title: 'Service Requests', href: '/service-request' },
                { title: request.reference_no, href: '#' },
            ]}
        >
            <Head title={`Request ${request.reference_no}`} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                {/* Top bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/service-request">
                            <Button variant="ghost" size="sm">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-semibold">
                                {request.company_name}
                            </h1>
                            <p className="font-mono text-xs text-muted-foreground">
                                {request.reference_no} ·{' '}
                                {new Date(request.created_at).toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <StatusBadge status={request.status} />
                        <Button
                            variant="ghost"
                            className="text-red-500 hover:text-red-700"
                            onClick={destroy}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {/* Left column */}
                    <div className="space-y-4 md:col-span-2">
                        <Card title="Client">
                            <div className="flex items-start gap-2 text-sm">
                                <Building2 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="font-semibold">
                                        {request.company_name}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {request.contact_name}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="h-4 w-4" />
                                {request.contact_email}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                <Phone className="h-4 w-4" />
                                {request.contact_phone}
                            </div>
                            {request.site_address && (
                                <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                    <MapPin className="h-4 w-4" />
                                    {request.site_address}
                                    {request.sub_city && `, ${request.sub_city}`}
                                    {request.city && `, ${request.city}`}
                                </div>
                            )}
                        </Card>

                        <Card title="Request">
                            <Row
                                label="Service"
                                value={
                                    request.service?.title ??
                                    request.service_title ??
                                    '—'
                                }
                            />
                            <Row label="Urgency" value={request.urgency} />
                            <Row
                                label="Preferred date"
                                value={
                                    request.preferred_date
                                        ? `${request.preferred_date}${request.preferred_time ? ' ' + request.preferred_time : ''}`
                                        : '—'
                                }
                            />
                            <Row
                                label="Headcount"
                                value={request.headcount ?? '—'}
                            />
                            <Row
                                label="Estimated hours"
                                value={request.estimated_hours ?? '—'}
                            />

                            <div className="mt-3 border-t border-border pt-3">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Description
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-sm">
                                    {request.description}
                                </p>
                            </div>
                        </Card>

                        <Card title="Budget">
                            <Row
                                label="Range"
                                value={
                                    request.budget_min !== null ||
                                    request.budget_max !== null
                                        ? `${request.budget_min ?? '?'} – ${request.budget_max ?? '?'} ETB`
                                        : '—'
                                }
                            />
                            <Row label="Billing cycle" value={request.billing_cycle} />
                            {request.special_requirements && (
                                <div className="mt-3 border-t border-border pt-3">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Special requirements
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm">
                                        {request.special_requirements}
                                    </p>
                                </div>
                            )}
                        </Card>

                        <Card title="Admin notes">
                            <textarea
                                value={adminNotes}
                                onChange={(e) => setAdminNotes(e.target.value)}
                                placeholder="Internal notes about this request…"
                                className={textareaClass}
                            />
                        </Card>
                    </div>

                    {/* Right column */}
                    <div className="space-y-4">
                        <form
                            onSubmit={save}
                            className="space-y-4 rounded-lg border p-5"
                        >
                            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                Manage
                            </h2>

                            <div>
                                <Label htmlFor="status">Status</Label>
                                <select
                                    id="status"
                                    value={status}
                                    onChange={(e) =>
                                        setStatus(e.target.value as RequestStatus)
                                    }
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="submitted">Submitted</option>
                                    <option value="reviewing">Reviewing</option>
                                    <option value="assigned">Assigned</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="urgency">Urgency</Label>
                                <select
                                    id="urgency"
                                    value={urgency}
                                    onChange={(e) =>
                                        setUrgency(e.target.value as Urgency)
                                    }
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="low">Low</option>
                                    <option value="normal">Normal</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="rejection_reason">
                                    Rejection reason (optional)
                                </Label>
                                <textarea
                                    id="rejection_reason"
                                    value={rejectionReason}
                                    onChange={(e) =>
                                        setRejectionReason(e.target.value)
                                    }
                                    placeholder="Only used if status = rejected"
                                    className={`mt-1 ${textareaClass}`}
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={processing}
                                className="w-full"
                            >
                                {processing ? 'Saving…' : 'Save changes'}
                            </Button>
                        </form>

                        <div className="rounded-lg border p-5">
                            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                Assign Provider
                            </h2>

                            {request.provider ? (
                                <div className="mt-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                                    ✓ Currently assigned to{' '}
                                    <b>{request.provider.name}</b>
                                    {request.assigned_at && (
                                        <span className="block text-xs">
                                            {new Date(request.assigned_at).toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    No provider assigned yet.
                                </p>
                            )}

                            {providers.length === 0 ? (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    No approved providers match this service.
                                </p>
                            ) : (
                                <>
                                    <select
                                        value={providerId}
                                        onChange={(e) =>
                                            setProviderId(
                                                e.target.value
                                                    ? Number(e.target.value)
                                                    : '',
                                            )
                                        }
                                        className="mt-3 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                    >
                                        <option value="">— Choose provider —</option>
                                        {providers.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} {p.city ? `(${p.city})` : ''}
                                            </option>
                                        ))}
                                    </select>

                                    <Button
                                        type="button"
                                        className="mt-3 w-full bg-green-600 hover:bg-green-700"
                                        onClick={assignProvider}
                                    >
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Assign provider
                                    </Button>
                                </>
                            )}
                        </div>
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
            <div>{children}</div>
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

function StatusBadge({ status }: { status: RequestStatus }) {
    const map: Record<RequestStatus, { label: string; cls: string }> = {
        submitted:   { label: 'Submitted',   cls: 'bg-yellow-100 text-yellow-800' },
        reviewing:   { label: 'Reviewing',   cls: 'bg-orange-100 text-orange-800' },
        assigned:    { label: 'Assigned',    cls: 'bg-blue-100 text-blue-800' },
        in_progress: { label: 'In Progress', cls: 'bg-purple-100 text-purple-800' },
        completed:   { label: 'Completed',   cls: 'bg-green-100 text-green-800' },
        cancelled:   { label: 'Cancelled',   cls: 'bg-gray-200 text-gray-700' },
        rejected:    { label: 'Rejected',    cls: 'bg-red-100 text-red-800' },
    };
    const cfg = map[status] ?? map.submitted;
    return (
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${cfg.cls}`}>
            {cfg.label}
        </span>
    );
}