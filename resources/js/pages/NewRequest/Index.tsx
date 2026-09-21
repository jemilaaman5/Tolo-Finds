import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    ClipboardList, Search, Eye, ArrowLeft, CheckCircle2, XCircle,
    Clock, User as UserIcon, Building2, Calendar, MapPin, DollarSign,
    ThumbsUp, ThumbsDown, PlayCircle, Flag, Send, UserPlus, Save,
    AlertCircle, Ban,
} from 'lucide-react';

// ---------- Types ----------
type Mode = 'list' | 'show';
type Status = 'draft' | 'submitted' | 'in_review' | 'approved' | 'rejected' | 'completed' | 'cancelled';
type Priority = 'low' | 'normal' | 'high' | 'urgent';

interface ClientRef {
    id: number;
    company_name: string;
    contact_name: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    logo_url?: string | null;
}

interface ServiceRequestRow {
    request_id: number;
    request_code: string;
    service_id: number;
    service_title: string;
    price_snapshot: number;
    price_type_snapshot: string | null;
    service_description: string | null;
    service_category: string | null;
    priority: Priority;
    location: string | null;
    preferred_date: string | null;
    requested_at: string;
    estimated_cost: number;
    status: Status;
    rejection_reason: string | null;
    admin_notes: string | null;
    submitted_at: string | null;
    reviewed_at: string | null;
    completed_at: string | null;
    client?: ClientRef | null;
    created_by_user?: { id: number; name: string } | null;
    assigned_to_user?: { id: number; name: string } | null;
    reviewed_by_user?: { id: number; name: string } | null;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface Staff { id: number; name: string; }

interface Props {
    mode?: Mode;
    requests?: Paginated<ServiceRequestRow>;
    request?: ServiceRequestRow;
    staff?: Staff[];
    kpi?: {
        total: number;
        draft: number;
        submitted: number;
        in_review: number;
        approved: number;
        rejected: number;
        completed: number;
    };
    statuses?: string[];
    priorities?: string[];
    filters?: {
        search?: string;
        status?: string;
        priority?: string;
        assigned_to?: number | string;
        from_date?: string;
        to_date?: string;
    };
}

// ---------- Style ----------
const containerClasses = 'p-4 md:p-6 max-w-7xl mx-auto';
const cardClasses = 'bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 md:p-6';
const inputClasses =
    'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClasses = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
const btnPrimary =
    'inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition disabled:opacity-50';
const btnSecondary =
    'inline-flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md transition';
const btnView =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-gray-500 hover:bg-gray-600 text-white rounded-md transition';
const btnApprove =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md transition';
const btnReject =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition';
const btnReview =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition';
const btnComplete =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition';

const csrfToken = () =>
    (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

const statusStyles: Record<Status, string> = {
    draft:      'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    submitted:  'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
    in_review:  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
    approved:   'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
    rejected:   'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    completed:  'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    cancelled:  'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
};

const priorityStyles: Record<Priority, string> = {
    low:    'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
    normal: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
    high:   'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-200',
    urgent: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
};

const fmt = (n: number) =>
    Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- Component ----------
export default function NewRequestIndex({
    mode = 'list',
    requests,
    request,
    staff = [],
    kpi,
    statuses = [],
    priorities = [],
    filters = {},
}: Props) {
    const { props } = usePage<any>();
    const perms: string[] = props.auth?.user?.permissions || [];
    const can = (p: string) => perms.includes(p);

    const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');
    const swalDark = {
        background: isDark ? '#1f2937' : '#fff',
        color: isDark ? '#f3f4f6' : '#111827',
    };

    const [search, setSearch] = useState(filters.search || '');
    const [notes, setNotes] = useState(request?.admin_notes || '');
    const [assignedTo, setAssignedTo] = useState<number | string>(
        request?.assigned_to_user?.id || ''
    );

    // ---------- Helpers ----------
    const action = async (
        url: string,
        body: any,
        onSuccess?: () => void
    ) => {
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify(body),
            redirect: 'manual',
        });

        if (res.type === 'opaqueredirect' || res.status === 302 || res.status === 303 || res.ok) {
            Swal.fire({ icon: 'success', title: 'Done', timer: 1000, showConfirmButton: false, ...swalDark });
            onSuccess?.();
        } else {
            const data = await res.json().catch(() => ({}));
            Swal.fire({ icon: 'error', title: 'Error', text: data?.errors?.error || 'Action failed.', ...swalDark });
        }
    };

    // ---------- Actions ----------
    const startReview = (r: ServiceRequestRow) => {
        Swal.fire({
            icon: 'question',
            title: 'Start Review?',
            text: `${r.request_code} — ${r.service_title}`,
            showCancelButton: true,
            confirmButtonText: 'Start',
            ...swalDark,
        }).then((c) => {
            if (!c.isConfirmed) return;
            action(`/new-request/${r.request_id}/start-review`, {}, () => router.reload());
        });
    };

    const approveRequest = (r: ServiceRequestRow) => {
        Swal.fire({
            icon: 'question',
            title: 'Approve Request?',
            html: `
                <div style="text-align:left;font-size:14px">
                    <div><strong>${r.request_code}</strong> — ${r.service_title}</div>
                    <div style="margin-top:8px">Client: <strong>${r.client?.company_name ?? '—'}</strong></div>
                    <div>Estimated Cost: <strong>${fmt(r.estimated_cost)}</strong></div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Approve',
            confirmButtonColor: '#16a34a',
            ...swalDark,
        }).then((c) => {
            if (!c.isConfirmed) return;
            action(`/new-request/${r.request_id}/approve`, {}, () => router.reload());
        });
    };

    const rejectRequest = (r: ServiceRequestRow) => {
        Swal.fire({
            icon: 'warning',
            title: 'Reject Request',
            input: 'textarea',
            inputPlaceholder: 'Reason (min 5 chars) — sent to the client',
            inputValidator: (v) => (!v || v.trim().length < 5 ? 'Reason required (min 5 chars)' : null),
            showCancelButton: true,
            confirmButtonText: 'Reject',
            confirmButtonColor: '#dc2626',
            ...swalDark,
        }).then((c) => {
            if (!c.isConfirmed) return;
            action(`/new-request/${r.request_id}/reject`, { reason: c.value }, () => router.reload());
        });
    };

    const completeRequest = (r: ServiceRequestRow) => {
        Swal.fire({
            icon: 'question',
            title: 'Mark as Completed?',
            text: `${r.request_code} — ${r.service_title}`,
            showCancelButton: true,
            confirmButtonText: 'Complete',
            confirmButtonColor: '#059669',
            ...swalDark,
        }).then((c) => {
            if (!c.isConfirmed) return;
            action(`/new-request/${r.request_id}/complete`, {}, () => router.reload());
        });
    };

    const saveNotes = () => {
        if (!request) return;
        action(`/new-request/${request.request_id}/notes`, { admin_notes: notes }, () => router.reload());
    };

    const assignStaff = () => {
        if (!request) return;
        action(
            `/new-request/${request.request_id}/assign`,
            { assigned_to: assignedTo },
            () => router.reload()
        );
    };

    // ---------- KPI Card ----------
    const Kpi = ({
        icon, label, value, color = 'blue',
    }: { icon: React.ReactNode; label: string; value: number; color?: string }) => {
        const map: Record<string, string> = {
            blue:    'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300',
            green:   'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-300',
            yellow:  'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600 dark:text-yellow-300',
            red:     'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300',
            emerald: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300',
            gray:    'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300',
        };
        return (
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 flex items-start gap-3">
                <div className={`p-2 rounded-lg ${map[color]}`}>{icon}</div>
                <div className="min-w-0">
                    <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase">{label}</div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">{value}</div>
                </div>
            </div>
        );
    };

    // ============================================================
    // LIST
    // ============================================================
    const renderList = () => (
        <div className={containerClasses}>
            <div className="flex items-center gap-2 mb-4">
                <ClipboardList size={24} className="text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    Service Requests — Review Queue
                </h1>
            </div>

            {/* KPIs */}
            {kpi && (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-5">
                    <Kpi icon={<ClipboardList size={18} />} label="Total" value={kpi.total} color="blue" />
                    <Kpi icon={<Ban size={18} />} label="Draft" value={kpi.draft} color="gray" />
                    <Kpi icon={<Send size={18} />} label="Submitted" value={kpi.submitted} color="blue" />
                    <Kpi icon={<Clock size={18} />} label="In Review" value={kpi.in_review} color="yellow" />
                    <Kpi icon={<CheckCircle2 size={18} />} label="Approved" value={kpi.approved} color="green" />
                    <Kpi icon={<XCircle size={18} />} label="Rejected" value={kpi.rejected} color="red" />
                    <Kpi icon={<Flag size={18} />} label="Completed" value={kpi.completed} color="emerald" />
                </div>
            )}

            {/* Filters */}
            <div className={`${cardClasses} mb-4`}>
                <div className="flex flex-col md:flex-row gap-3 flex-wrap">
                    <div className="flex-1 min-w-[220px] relative">
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search code, service, or client..."
                            className={`${inputClasses} pl-10`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter')
                                    router.get('/new-request', { ...filters, search }, { preserveState: true });
                            }}
                        />
                    </div>
                    <select
                        className={inputClasses + ' md:w-44'}
                        value={filters.status || ''}
                        onChange={(e) =>
                            router.get('/new-request', { ...filters, status: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Statuses</option>
                        {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select
                        className={inputClasses + ' md:w-40'}
                        value={filters.priority || ''}
                        onChange={(e) =>
                            router.get('/new-request', { ...filters, priority: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Priorities</option>
                        {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <select
                        className={inputClasses + ' md:w-52'}
                        value={filters.assigned_to || ''}
                        onChange={(e) =>
                            router.get('/new-request', { ...filters, assigned_to: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Assignees</option>
                        {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <button
                        className={btnSecondary}
                        onClick={() => router.get('/new-request', { ...filters, search }, { preserveState: true })}
                    >
                        <Search size={16} /> Search
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className={cardClasses + ' overflow-x-auto'}>
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                            {['Code', 'Client', 'Service', 'Priority', 'Preferred', 'Est. Cost', 'Status', 'Assigned', 'Actions'].map((h) => (
                                <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {requests?.data?.length ? (
                            requests.data.map((r) => (
                                <tr key={r.request_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td className="px-4 py-2 text-sm font-mono text-gray-700 dark:text-gray-300">
                                        {r.request_code}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <div className="font-medium text-gray-900 dark:text-gray-100">
                                            {r.client?.company_name ?? '—'}
                                        </div>
                                        {r.client?.contact_name && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {r.client.contact_name}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">
                                        {r.service_title}
                                        {r.service_category && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{r.service_category}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${priorityStyles[r.priority]}`}>
                                            {r.priority}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                                        {r.preferred_date || '—'}
                                    </td>
                                    <td className="px-4 py-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        {fmt(r.estimated_cost)}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${statusStyles[r.status]}`}>
                                            {r.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                        {r.assigned_to_user?.name || '—'}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <div className="flex gap-2 flex-wrap">
                                            <button
                                                className={btnView}
                                                onClick={() => router.get(`/new-request/${r.request_id}`)}
                                                title="Open"
                                            >
                                                <Eye size={14} />
                                            </button>
                                            {r.status === 'submitted' && (
                                                <button
                                                    className={btnReview}
                                                    onClick={() => startReview(r)}
                                                    title="Start review"
                                                >
                                                    <PlayCircle size={14} />
                                                </button>
                                            )}
                                            {['submitted', 'in_review'].includes(r.status) && (
                                                <>
                                                    <button className={btnApprove} onClick={() => approveRequest(r)} title="Approve">
                                                        <ThumbsUp size={14} />
                                                    </button>
                                                    <button className={btnReject} onClick={() => rejectRequest(r)} title="Reject">
                                                        <ThumbsDown size={14} />
                                                    </button>
                                                </>
                                            )}
                                            {r.status === 'approved' && (
                                                <button className={btnComplete} onClick={() => completeRequest(r)} title="Complete">
                                                    <Flag size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={9} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                    No service requests found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {requests?.links && requests.links.length > 3 && (
                    <div className="flex flex-wrap gap-1 mt-4">
                        {requests.links.map((link, i) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url)}
                                className={`px-3 py-1 rounded text-sm ${
                                    link.active
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                                } ${!link.url ? 'opacity-50 cursor-not-allowed' : ''}`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    // ============================================================
    // SHOW
    // ============================================================
    const renderShow = () => {
        if (!request) return null;

        return (
            <div className={containerClasses}>
                <button className={btnSecondary + ' mb-4'} onClick={() => router.get('/new-request')}>
                    <ArrowLeft size={16} /> Back to Queue
                </button>

                <div className={cardClasses}>
                    {/* Header */}
                    <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <ClipboardList size={22} /> {request.request_code}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3 mt-2">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${statusStyles[request.status]}`}>
                                    {request.status}
                                </span>
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${priorityStyles[request.priority]}`}>
                                    {request.priority}
                                </span>
                                {request.submitted_at && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        Submitted {new Date(request.submitted_at).toLocaleString()}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-2 flex-wrap">
                            {request.status === 'submitted' && (
                                <button className={btnReview} onClick={() => startReview(request)}>
                                    <PlayCircle size={16} /> Start Review
                                </button>
                            )}
                            {['submitted', 'in_review'].includes(request.status) && (
                                <>
                                    <button className={btnApprove} onClick={() => approveRequest(request)}>
                                        <ThumbsUp size={16} /> Approve
                                    </button>
                                    <button className={btnReject} onClick={() => rejectRequest(request)}>
                                        <ThumbsDown size={16} /> Reject
                                    </button>
                                </>
                            )}
                            {request.status === 'approved' && (
                                <button className={btnComplete} onClick={() => completeRequest(request)}>
                                    <Flag size={16} /> Mark Complete
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Rejection note */}
                    {request.status === 'rejected' && request.rejection_reason && (
                        <div className="mb-6 p-4 rounded-md bg-red-50 dark:bg-red-900/20 text-sm text-red-800 dark:text-red-200 flex items-start gap-2">
                            <AlertCircle size={16} className="mt-0.5 shrink-0" />
                            <div>
                                <div className="font-semibold mb-1">Rejection reason</div>
                                <div>{request.rejection_reason}</div>
                            </div>
                        </div>
                    )}

                    {/* Info grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <Section title="Request" icon={<ClipboardList size={16} />}>
                            <Row label="Service" value={request.service_title} />
                            <Row label="Category" value={request.service_category} />
                            <Row label="Est. Cost" value={fmt(request.estimated_cost)} icon={<DollarSign size={12} />} />
                            <Row label="Preferred Date" value={request.preferred_date} icon={<Calendar size={12} />} />
                            <Row label="Location" value={request.location} icon={<MapPin size={12} />} />
                            <Row label="Requested" value={new Date(request.requested_at).toLocaleString()} />
                        </Section>

                        <Section title="Client" icon={<Building2 size={16} />}>
                            <Row label="Company" value={request.client?.company_name} />
                            <Row label="Contact" value={request.client?.contact_name} icon={<UserIcon size={12} />} />
                            <Row label="Email" value={request.client?.contact_email} />
                            <Row label="Phone" value={request.client?.contact_phone} />
                        </Section>

                        <div className="md:col-span-2">
                            <Section title="Description" icon={<ClipboardList size={16} />}>
                                <div className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-line">
                                    {request.service_description || '—'}
                                </div>
                            </Section>
                        </div>
                    </div>

                    {/* Assignment */}
                    <Section title="Assignment" icon={<UserPlus size={16} />} className="mb-6">
                        <div className="flex gap-3 items-end">
                            <div className="flex-1">
                                <select
                                    className={inputClasses}
                                    value={assignedTo}
                                    onChange={(e) => setAssignedTo(e.target.value)}
                                >
                                    <option value="">Unassigned</option>
                                    {staff.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <button className={btnPrimary} onClick={assignStaff} disabled={!assignedTo}>
                                <UserPlus size={16} /> Assign
                            </button>
                        </div>
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Currently assigned to:{' '}
                            <strong>{request.assigned_to_user?.name || 'nobody'}</strong>
                        </div>
                    </Section>

                    {/* Admin notes */}
                    <Section title="Admin Notes" icon={<AlertCircle size={16} />}>
                        <textarea
                            rows={3}
                            className={inputClasses}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Internal notes about this request..."
                        />
                        <button className={btnPrimary + ' mt-2'} onClick={saveNotes}>
                            <Save size={16} /> Save Notes
                        </button>
                    </Section>
                </div>
            </div>
        );
    };

    return (
        <AppLayout>
            <Head title="Service Requests — Review" />
            {mode === 'list' && renderList()}
            {mode === 'show' && renderShow()}
        </AppLayout>
    );
}

// ---------- Helpers ----------
function Section({
    title, icon, children, className = '',
}: { title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
    return (
        <div className={className}>
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-blue-600 dark:text-blue-400">{icon}</span>
                <h2 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h2>
            </div>
            <div className="space-y-2">{children}</div>
        </div>
    );
}

function Row({
    label, value, icon,
}: { label: string; value?: string | null; icon?: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-3 text-sm">
            <span className="text-gray-500 dark:text-gray-400 shrink-0">{label}</span>
            <span className="text-gray-900 dark:text-gray-100 text-right flex items-center gap-1">
                {icon}
                {value || '—'}
            </span>
        </div>
    );
}