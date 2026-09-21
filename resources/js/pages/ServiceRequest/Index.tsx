import React, { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Wrench, Search, Plus, Eye, ArrowLeft, Save, X, Calendar,
    MapPin, AlertCircle, Clock, CheckCircle2, XCircle, FileText,
    ClipboardList, User as UserIcon, DollarSign, Ban,
    Edit, Send,
} from 'lucide-react';

// ---------- Types ----------
type Mode = 'list' | 'create' | 'edit' | 'show';
type Status = 'draft' | 'submitted' | 'in_review' | 'approved' | 'rejected' | 'completed' | 'cancelled';
type Priority = 'low' | 'normal' | 'high' | 'urgent';

interface Category { id: number; name: string; }

interface ServiceOption {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    featured_image: string | null;
    price: number | null;
    price_type: string | null;
    category: Category | null;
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
    submitted_at: string | null;
    reviewed_at: string | null;
    completed_at: string | null;
    service?: { id: number; title: string; slug: string; featured_image: string | null };
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    mode?: Mode;
    needsApproval?: boolean;
    requests?: Paginated<ServiceRequestRow> | null;
    request?: ServiceRequestRow;
    kpi?: {
        total: number;
        draft: number;
        submitted: number;
        in_review: number;
        approved: number;
        completed: number;
        rejected: number;
    } | null;
    client?: any;
    services?: ServiceOption[];
    statuses?: string[];
    priorities?: string[];
    filters?: { search?: string; status?: string; priority?: string };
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
const btnDanger =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition';
const btnEdit =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md transition';
const btnSubmit =
    'inline-flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md transition';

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
export default function ServiceRequestIndex({
    mode = 'list',
    needsApproval = false,
    requests,
    request,
    kpi,
    services = [],
    statuses = [],
    priorities = [],
    filters = {},
}: Props) {
    const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');
    const swalDark = {
        background: isDark ? '#1f2937' : '#fff',
        color: isDark ? '#f3f4f6' : '#111827',
    };

    const [search, setSearch] = useState(filters.search || '');
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Form is initialised from `request` when editing, otherwise fresh
    const [form, setForm] = useState({
        service_id: (request?.service_id as number | string) || '',
        service_description: request?.service_description || '',
        priority: (request?.priority as Priority) || 'normal',
        location: request?.location || '',
        preferred_date: request?.preferred_date || '',
        status: (request?.status === 'submitted' ? 'submitted' : 'draft') as 'draft' | 'submitted',
    });

    const selectedService = useMemo(
        () => services.find((s) => s.id === Number(form.service_id)),
        [services, form.service_id]
    );

    const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

    // ---------- Submit (create or update) ----------
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const isEdit = mode === 'edit';
        const url = isEdit ? `/service-request/${request?.request_id}` : '/service-request';
        const payload = isEdit ? { ...form, _method: 'PUT' } : form;

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken(),
                    Accept: 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (res.status === 422) {
                const data = await res.json();
                setErrors(data.errors || {});
                Swal.fire({ icon: 'error', title: 'Validation Error', text: 'Please check the form.', ...swalDark });
                return;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.errors?.error || 'Submission failed.');
            }

            const isSubmit = form.status === 'submitted';
            await Swal.fire({
                icon: 'success',
                title: isEdit ? 'Request Updated' : 'Request ' + (isSubmit ? 'Submitted' : 'Saved'),
                text: isSubmit
                    ? 'Your request has been submitted for review.'
                    : 'Your draft has been saved.',
                timer: 1300,
                showConfirmButton: false,
                ...swalDark,
            });
            router.get('/service-request');
        } catch (err: any) {
            Swal.fire({ icon: 'error', title: 'Error', text: err.message, ...swalDark });
        } finally {
            setProcessing(false);
        }
    };

    // ---------- Submit existing draft ----------
    const submitDraft = async (r: ServiceRequestRow) => {
        const confirm = await Swal.fire({
            icon: 'question',
            title: 'Submit Request for Review?',
            text: `${r.request_code} — ${r.service_title}`,
            showCancelButton: true,
            confirmButtonText: 'Submit',
            cancelButtonText: 'Keep as Draft',
            ...swalDark,
        });
        if (!confirm.isConfirmed) return;

        const res = await fetch(`/service-request/${r.request_id}/submit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
            },
            body: JSON.stringify({}),
        });

        if (res.ok || res.redirected) {
            Swal.fire({ icon: 'success', title: 'Submitted', timer: 1000, showConfirmButton: false, ...swalDark });
            router.reload();
        } else {
            const data = await res.json().catch(() => ({}));
            Swal.fire({ icon: 'error', title: 'Error', text: data?.errors?.error || 'Failed.', ...swalDark });
        }
    };

    // ---------- Cancel ----------
    const cancelRequest = async (r: ServiceRequestRow) => {
        const confirm = await Swal.fire({
            icon: 'warning',
            title: 'Cancel Request?',
            text: `${r.request_code} — ${r.service_title}`,
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            confirmButtonText: 'Yes, cancel',
            cancelButtonText: 'Keep',
            ...swalDark,
        });
        if (!confirm.isConfirmed) return;

        const res = await fetch(`/service-request/${r.request_id}/cancel`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
            },
            body: JSON.stringify({}),
        });

        if (res.ok || res.redirected) {
            Swal.fire({ icon: 'success', title: 'Cancelled', timer: 1000, showConfirmButton: false, ...swalDark });
            router.reload();
        } else {
            const data = await res.json().catch(() => ({}));
            Swal.fire({ icon: 'error', title: 'Error', text: data?.errors?.error || 'Failed.', ...swalDark });
        }
    };

    // ============================================================
    // LIST
    // ============================================================
    const renderList = () => {
        if (needsApproval) {
            return (
                <div className={containerClasses}>
                    <div className={cardClasses}>
                        <div className="text-center py-10">
                            <AlertCircle size={56} className="mx-auto mb-3 text-yellow-600" />
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                                Corporate Account Required
                            </h1>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                                You need an approved corporate account to submit and view service requests.
                            </p>
                            <button
                                className={btnPrimary}
                                onClick={() => router.get('/client-onboarding')}
                            >
                                <FileText size={16} /> Go to Onboarding
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className={containerClasses}>
                <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <Wrench size={24} /> Corporate Service Requests
                    </h1>
                    <button
                        className={btnPrimary}
                        onClick={() => router.get('/service-request/create')}
                    >
                        <Plus size={18} /> New Request
                    </button>
                </div>

                {/* KPIs */}
                {kpi && (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-5">
                        <Kpi icon={<ClipboardList size={18} />} label="Total" value={kpi.total} color="blue" />
                        <Kpi icon={<FileText size={18} />} label="Draft" value={kpi.draft} color="gray" />
                        <Kpi icon={<Clock size={18} />} label="Submitted" value={kpi.submitted} color="blue" />
                        <Kpi icon={<Clock size={18} />} label="In Review" value={kpi.in_review} color="yellow" />
                        <Kpi icon={<CheckCircle2 size={18} />} label="Approved" value={kpi.approved} color="green" />
                        <Kpi icon={<CheckCircle2 size={18} />} label="Completed" value={kpi.completed} color="emerald" />
                        <Kpi icon={<XCircle size={18} />} label="Rejected" value={kpi.rejected} color="red" />
                    </div>
                )}

                {/* Filters */}
                <div className={`${cardClasses} mb-4`}>
                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by code or service..."
                                className={`${inputClasses} pl-10`}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter')
                                        router.get('/service-request', { ...filters, search }, { preserveState: true });
                                }}
                            />
                        </div>
                        <select
                            className={inputClasses + ' md:w-44'}
                            value={filters.status || ''}
                            onChange={(e) =>
                                router.get('/service-request', { ...filters, status: e.target.value || undefined }, { preserveState: true })
                            }
                        >
                            <option value="">All Statuses</option>
                            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <select
                            className={inputClasses + ' md:w-40'}
                            value={filters.priority || ''}
                            onChange={(e) =>
                                router.get('/service-request', { ...filters, priority: e.target.value || undefined }, { preserveState: true })
                            }
                        >
                            <option value="">All Priorities</option>
                            {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                        <button
                            className={btnSecondary}
                            onClick={() => router.get('/service-request', { ...filters, search }, { preserveState: true })}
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
                                {['Code', 'Service', 'Priority', 'Preferred Date', 'Est. Cost', 'Status', 'Submitted', 'Actions'].map((h) => (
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
                                        <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                                            {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                                        </td>
                                        <td className="px-4 py-2 text-sm">
                                            <div className="flex gap-2 flex-wrap">
                                                <button
                                                    className={btnView}
                                                    onClick={() => router.get(`/service-request/${r.request_id}`)}
                                                    title="View"
                                                >
                                                    <Eye size={14} />
                                                </button>

                                                {r.status === 'draft' && (
                                                    <button
                                                        className={btnEdit}
                                                        onClick={() => router.get(`/service-request/${r.request_id}/edit`)}
                                                        title="Edit draft"
                                                    >
                                                        <Edit size={14} />
                                                    </button>
                                                )}

                                                {r.status === 'draft' && (
                                                    <button
                                                        className={btnSubmit}
                                                        onClick={() => submitDraft(r)}
                                                        title="Submit for review"
                                                    >
                                                        <Send size={14} />
                                                    </button>
                                                )}

                                                {['draft', 'submitted'].includes(r.status) && (
                                                    <button
                                                        className={btnDanger}
                                                        onClick={() => cancelRequest(r)}
                                                        title="Cancel"
                                                    >
                                                        <Ban size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                        No service requests yet.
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
    };

    // ============================================================
    // CREATE / EDIT FORM
    // ============================================================
    const renderForm = () => {
        const isEdit = mode === 'edit';

        return (
            <div className="p-4 md:p-6 max-w-3xl mx-auto">
                <button className={btnSecondary + ' mb-4'} onClick={() => router.get('/service-request')}>
                    <ArrowLeft size={16} /> Back
                </button>

                <div className={cardClasses}>
                    <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        {isEdit ? <Edit size={22} /> : <Plus size={22} />}
                        {isEdit ? `Edit ${request?.request_code}` : 'New Service Request'}
                    </h1>

                    <form onSubmit={submit} className="space-y-5">
                        {/* Service picker */}
                        <div>
                            <label className={labelClasses}>Service *</label>
                            <select
                                className={inputClasses}
                                value={form.service_id}
                                onChange={(e) => set('service_id', e.target.value)}
                                required
                            >
                                <option value="">Select a service...</option>
                                {services.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.title}
                                        {s.category ? ` — ${s.category.name}` : ''}
                                        {s.price !== null ? ` (${fmt(s.price)} ${s.price_type || ''})` : ''}
                                    </option>
                                ))}
                            </select>
                            {errors.service_id && <p className="text-red-500 text-xs mt-1">{errors.service_id}</p>}
                        </div>

                        {/* Preview of the selected service */}
                        {selectedService && (
                            <div className="p-3 rounded-md bg-blue-50 dark:bg-blue-900/20 flex items-start gap-3">
                                {selectedService.featured_image && (
                                    <img
                                        src={selectedService.featured_image}
                                        alt=""
                                        className="w-16 h-16 rounded object-cover"
                                    />
                                )}
                                <div className="min-w-0">
                                    <div className="font-medium text-gray-900 dark:text-gray-100">
                                        {selectedService.title}
                                    </div>
                                    {selectedService.description && (
                                        <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                                            {selectedService.description}
                                        </div>
                                    )}
                                    {selectedService.price !== null && (
                                        <div className="text-sm font-semibold text-blue-700 dark:text-blue-300 mt-1">
                                            {fmt(selectedService.price)} {selectedService.price_type || ''}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Priority */}
                        <div>
                            <label className={labelClasses}>Priority *</label>
                            <select
                                className={inputClasses}
                                value={form.priority}
                                onChange={(e) => set('priority', e.target.value)}
                            >
                                <option value="low">Low</option>
                                <option value="normal">Normal</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>

                        {/* Preferred date */}
                        <div>
                            <label className={labelClasses}>Preferred Date</label>
                            <input
                                type="date"
                                className={inputClasses}
                                value={form.preferred_date}
                                min={new Date().toISOString().slice(0, 10)}
                                onChange={(e) => set('preferred_date', e.target.value)}
                            />
                            {errors.preferred_date && (
                                <p className="text-red-500 text-xs mt-1">{errors.preferred_date}</p>
                            )}
                        </div>

                        {/* Location */}
                        <div>
                            <label className={labelClasses}>Service Location</label>
                            <input
                                className={inputClasses}
                                value={form.location}
                                onChange={(e) => set('location', e.target.value)}
                                placeholder="Where should the service be delivered?"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className={labelClasses}>Description / Notes</label>
                            <textarea
                                rows={4}
                                className={inputClasses}
                                value={form.service_description}
                                onChange={(e) => set('service_description', e.target.value)}
                                placeholder="Give us more detail about what you need..."
                            />
                        </div>

                        {/* Save as */}
                        <div>
                            <label className={labelClasses}>Save As *</label>
                            <select
                                className={inputClasses}
                                value={form.status}
                                onChange={(e) => set('status', e.target.value)}
                            >
                                <option value="submitted">Submit for Review</option>
                                <option value="draft">Save as Draft</option>
                            </select>
                        </div>

                        <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <button type="submit" className={btnPrimary} disabled={processing}>
                                <Save size={18} />
                                {processing
                                    ? 'Saving…'
                                    : form.status === 'draft'
                                    ? isEdit ? 'Update Draft' : 'Save Draft'
                                    : isEdit ? 'Update & Submit' : 'Submit Request'}
                            </button>
                            <button
                                type="button"
                                className={btnSecondary}
                                onClick={() => router.get('/service-request')}
                            >
                                <X size={18} /> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    // ============================================================
    // SHOW
    // ============================================================
    const renderShow = () => {
        if (!request) return null;

        return (
            <div className="p-4 md:p-6 max-w-3xl mx-auto">
                <button className={btnSecondary + ' mb-4'} onClick={() => router.get('/service-request')}>
                    <ArrowLeft size={16} /> Back
                </button>

                <div className={cardClasses}>
                    <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <Wrench size={22} /> {request.request_code}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3 mt-2">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${statusStyles[request.status]}`}>
                                    {request.status}
                                </span>
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${priorityStyles[request.priority]}`}>
                                    {request.priority}
                                </span>
                                {request.submitted_at && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                        <Calendar size={12} />
                                        Submitted {new Date(request.submitted_at).toLocaleString()}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 flex-wrap">
                            {request.status === 'draft' && (
                                <button
                                    className={btnEdit}
                                    onClick={() => router.get(`/service-request/${request.request_id}/edit`)}
                                >
                                    <Edit size={16} /> Edit
                                </button>
                            )}
                            {request.status === 'draft' && (
                                <button
                                    className={btnSubmit}
                                    onClick={() => submitDraft(request)}
                                >
                                    <Send size={16} /> Submit
                                </button>
                            )}
                            {['draft', 'submitted'].includes(request.status) && (
                                <button
                                    className={btnDanger}
                                    onClick={() => cancelRequest(request)}
                                >
                                    <Ban size={16} /> Cancel
                                </button>
                            )}
                        </div>
                    </div>

                    {request.status === 'rejected' && request.rejection_reason && (
                        <div className="mb-6 p-4 rounded-md bg-red-50 dark:bg-red-900/20 text-sm text-red-800 dark:text-red-200 flex items-start gap-2">
                            <AlertCircle size={16} className="mt-0.5 shrink-0" />
                            <div>
                                <div className="font-semibold mb-1">Rejection reason</div>
                                <div>{request.rejection_reason}</div>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <Row label="Service" value={request.service_title} />
                        <Row label="Category" value={request.service_category} />
                        <Row label="Estimated Cost" value={fmt(request.estimated_cost)} icon={<DollarSign size={12} />} />
                        <Row label="Preferred Date" value={request.preferred_date} icon={<Calendar size={12} />} />
                        <Row label="Location" value={request.location} icon={<MapPin size={12} />} />
                        <div className="md:col-span-2">
                            <Row label="Description" value={request.service_description} />
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <AppLayout>
            <Head title="Service Requests" />
            {mode === 'list' && renderList()}
            {(mode === 'create' || mode === 'edit') && renderForm()}
            {mode === 'show' && renderShow()}
        </AppLayout>
    );
}

// ---------- Helpers ----------
function Kpi({
    icon, label, value, color = 'blue',
}: { icon: React.ReactNode; label: string; value: number; color?: string }) {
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