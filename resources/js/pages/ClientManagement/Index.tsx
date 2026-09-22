import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Users, Search, Eye, ArrowLeft, Building2, Mail, Phone, MapPin,
    CheckCircle2, XCircle, Clock, ThumbsUp, ThumbsDown, User as UserIcon,
    CreditCard, FileText, AlertCircle, Save, ExternalLink,
} from 'lucide-react';

// ---------- Types ----------
type Mode = 'list' | 'show';
type Status = 'pending' | 'approved' | 'rejected';

interface Client {
    id: number;
    user_id: number;
    company_name: string;
    legal_name: string | null;
    tin_number: string | null;
    business_license_no: string | null;
    industry: string | null;
    company_size: string | null;
    established_year: number | null;
    website: string | null;

    contact_name: string | null;
    contact_title: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    contact_alt_phone: string | null;

    address_line: string | null;
    city: string | null;
    sub_city: string | null;
    woreda: string | null;
    country: string | null;

    billing_email: string | null;
    billing_phone: string | null;
    billing_address: string | null;
    preferred_payment: string | null;
    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;

    has_license_doc: boolean;
    has_tin_doc: boolean;
    logo_url: string | null;

    status: Status;
    rejection_reason: string | null;
    admin_notes: string | null;
    reviewer: { id: number; name: string } | null;
    submitted_at: string | null;
    approved_at: string | null;
    rejected_at: string | null;
    created_at: string;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface KPI {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
}

interface Props {
    mode?: Mode;
    clients?: Paginated<Client>;
    client?: Client;
    kpi?: KPI;
    statuses?: Status[];
    industries?: string[];
    cities?: string[];
    filters?: {
        search?: string;
        status?: string;
        industry?: string;
        city?: string;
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
const btnSuccess =
    'inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition';
const btnDanger =
    'inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition';

const csrfToken = () =>
    (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

const statusStyles: Record<Status, string> = {
    pending:  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
    approved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
};
const statusIcon: Record<Status, React.ReactNode> = {
    pending:  <Clock size={12} />,
    approved: <CheckCircle2 size={12} />,
    rejected: <XCircle size={12} />,
};

// ---------- Component ----------
export default function ClientManagementIndex({
    mode = 'list',
    clients,
    client,
    kpi,
    statuses = [],
    industries = [],
    cities = [],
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
    const [notes, setNotes] = useState(client?.admin_notes || '');

    // ---------- Approve ----------
    const approveClient = async (c: Client) => {
        const confirm = await Swal.fire({
            icon: 'question',
            title: 'Approve Corporate Client?',
            html: `<div style="text-align:left">
                <div><strong>${c.company_name}</strong></div>
                <div style="color:#6b7280;font-size:13px;margin-top:4px">${c.contact_name ?? ''} — ${c.contact_email ?? ''}</div>
                <div style="color:#6b7280;font-size:12px;margin-top:8px">The client will receive an email and an in-app notification.</div>
            </div>`,
            showCancelButton: true,
            confirmButtonText: 'Approve',
            confirmButtonColor: '#16a34a',
            cancelButtonText: 'Cancel',
            ...swalDark,
        });
        if (!confirm.isConfirmed) return;

        const res = await fetch(`/client-management/${c.id}/approve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
            },
            body: JSON.stringify({}),
        });

        if (res.ok || res.redirected) {
            Swal.fire({ icon: 'success', title: 'Approved', timer: 1100, showConfirmButton: false, ...swalDark });
            router.reload({ only: ['clients', 'client', 'kpi'] });
        } else {
            const data = await res.json().catch(() => ({}));
            Swal.fire({ icon: 'error', title: 'Error', text: data?.errors?.error || 'Failed.', ...swalDark });
        }
    };

    // ---------- Reject ----------
    const rejectClient = async (c: Client) => {
        const { value: reason, isConfirmed } = await Swal.fire({
            icon: 'warning',
            title: 'Reject Corporate Client',
            html: `<div style="text-align:left;font-size:14px;margin-bottom:8px"><strong>${c.company_name}</strong></div>
                   <div style="text-align:left;font-size:12px;color:#6b7280">The client will receive an email with this reason.</div>`,
            input: 'textarea',
            inputPlaceholder: 'Reason for rejection (required, min 5 chars)',
            inputAttributes: { 'aria-label': 'Rejection reason' },
            showCancelButton: true,
            confirmButtonText: 'Reject',
            confirmButtonColor: '#dc2626',
            cancelButtonText: 'Cancel',
            inputValidator: (value) => {
                if (!value || value.trim().length < 5) return 'Please provide a reason (min 5 characters).';
                return null;
            },
            ...swalDark,
        });
        if (!isConfirmed) return;

        const res = await fetch(`/client-management/${c.id}/reject`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
            },
            body: JSON.stringify({ reason }),
        });

        if (res.ok || res.redirected) {
            Swal.fire({ icon: 'success', title: 'Rejected', timer: 1100, showConfirmButton: false, ...swalDark });
            router.reload({ only: ['clients', 'client', 'kpi'] });
        } else {
            const data = await res.json().catch(() => ({}));
            Swal.fire({ icon: 'error', title: 'Error', text: data?.errors?.error || 'Failed.', ...swalDark });
        }
    };

    // ---------- Save notes ----------
    const saveNotes = async () => {
        if (!client) return;
        const res = await fetch(`/client-management/${client.id}/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                Accept: 'application/json',
            },
            body: JSON.stringify({ admin_notes: notes }),
        });
        if (res.ok || res.redirected) {
            Swal.fire({ icon: 'success', title: 'Notes saved', timer: 1000, showConfirmButton: false, ...swalDark });
            router.reload({ only: ['client'] });
        } else {
            Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to save notes.', ...swalDark });
        }
    };

    // ---------- KPI Card ----------
    const Kpi = ({
        icon, label, value, color = 'blue',
    }: { icon: React.ReactNode; label: string; value: number; color?: string }) => {
        const map: Record<string, string> = {
            blue:   'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300',
            green:  'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-300',
            yellow: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600 dark:text-yellow-300',
            red:    'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300',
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
                <Users size={24} className="text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    Corporate Client Management
                </h1>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                <Kpi icon={<Users size={18} />} label="Total" value={kpi?.total ?? 0} color="blue" />
                <Kpi icon={<Clock size={18} />} label="Pending" value={kpi?.pending ?? 0} color="yellow" />
                <Kpi icon={<CheckCircle2 size={18} />} label="Approved" value={kpi?.approved ?? 0} color="green" />
                <Kpi icon={<XCircle size={18} />} label="Rejected" value={kpi?.rejected ?? 0} color="red" />
            </div>

            {/* Filters */}
            <div className={`${cardClasses} mb-4`}>
                <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search company, TIN, contact..."
                            className={`${inputClasses} pl-10`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter')
                                    router.get('/client-management', { ...filters, search }, { preserveState: true });
                            }}
                        />
                    </div>
                    <select
                        className={inputClasses + ' md:w-40'}
                        value={filters.status || ''}
                        onChange={(e) =>
                            router.get('/client-management', { ...filters, status: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Statuses</option>
                        {statuses.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                    <select
                        className={inputClasses + ' md:w-44'}
                        value={filters.industry || ''}
                        onChange={(e) =>
                            router.get('/client-management', { ...filters, industry: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Industries</option>
                        {industries.map((i) => (
                            <option key={i} value={i}>{i}</option>
                        ))}
                    </select>
                    <select
                        className={inputClasses + ' md:w-40'}
                        value={filters.city || ''}
                        onChange={(e) =>
                            router.get('/client-management', { ...filters, city: e.target.value || undefined }, { preserveState: true })
                        }
                    >
                        <option value="">All Cities</option>
                        {cities.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                    <button
                        className={btnSecondary}
                        onClick={() => router.get('/client-management', { ...filters, search }, { preserveState: true })}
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
                            {['Company', 'Industry', 'Contact', 'Location', 'TIN', 'Status', 'Actions'].map((h) => (
                                <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {clients?.data?.length ? (
                            clients.data.map((c) => (
                                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td className="px-4 py-2 text-sm">
                                        <div className="flex items-center gap-2">
                                            {c.logo_url ? (
                                                <img src={c.logo_url} alt="" className="w-8 h-8 rounded object-cover" />
                                            ) : (
                                                <div className="w-8 h-8 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500">
                                                    <Building2 size={14} />
                                                </div>
                                            )}
                                            <div>
                                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                                    {c.company_name}
                                                </div>
                                                {c.legal_name && (
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                        {c.legal_name}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                                        {c.industry || '—'}
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                                        <div>{c.contact_name || '—'}</div>
                                        {c.contact_email && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{c.contact_email}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                                        {c.city || '—'}
                                        {c.country && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{c.country}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-sm font-mono text-gray-600 dark:text-gray-400">
                                        {c.tin_number || '—'}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${statusStyles[c.status]}`}>
                                            {statusIcon[c.status]} {c.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <div className="flex gap-2 flex-wrap">
                                            <button
                                                className={btnView}
                                                onClick={() => router.get(`/client-management/${c.id}`)}
                                                title="View"
                                            >
                                                <Eye size={14} />
                                            </button>
                                            {c.status === 'pending' && (
                                                <>
                                                    <button
                                                        className={btnSuccess}
                                                        onClick={() => approveClient(c)}
                                                        title="Approve"
                                                    >
                                                        <ThumbsUp size={14} />
                                                    </button>
                                                    <button
                                                        className={btnDanger}
                                                        onClick={() => rejectClient(c)}
                                                        title="Reject"
                                                    >
                                                        <ThumbsDown size={14} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                    No corporate clients found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {clients?.links && clients.links.length > 3 && (
                    <div className="flex flex-wrap gap-1 mt-4">
                        {clients.links.map((link, i) => (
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
        if (!client) return null;

        return (
            <div className={containerClasses}>
                <button className={btnSecondary + ' mb-4'} onClick={() => router.get('/client-management')}>
                    <ArrowLeft size={16} /> Back
                </button>

                <div className={cardClasses}>
                    {/* Header */}
                    <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                        <div className="flex items-start gap-4">
                            {client.logo_url ? (
                                <img src={client.logo_url} alt="" className="w-16 h-16 rounded object-cover" />
                            ) : (
                                <div className="w-16 h-16 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500">
                                    <Building2 size={28} />
                                </div>
                            )}
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    {client.company_name}
                                </h1>
                                {client.legal_name && (
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{client.legal_name}</p>
                                )}
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${statusStyles[client.status]}`}>
                                        {statusIcon[client.status]} {client.status}
                                    </span>
                                    {client.submitted_at && (
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            Submitted {new Date(client.submitted_at).toLocaleString()}
                                        </span>
                                    )}
                                    {client.reviewer && (
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            Reviewed by {client.reviewer.name}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        {client.status === 'pending' && (
                            <div className="flex gap-2">
                                <button className={btnSuccess} onClick={() => approveClient(client)}>
                                    <ThumbsUp size={16} /> Approve
                                </button>
                                <button className={btnDanger} onClick={() => rejectClient(client)}>
                                    <ThumbsDown size={16} /> Reject
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Rejection reason */}
                    {client.status === 'rejected' && client.rejection_reason && (
                        <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-sm text-red-800 dark:text-red-200 flex items-start gap-2">
                            <XCircle size={16} className="mt-0.5 shrink-0" />
                            <div>
                                <div className="font-semibold mb-1">Rejection reason</div>
                                <div>{client.rejection_reason}</div>
                            </div>
                        </div>
                    )}

                    {/* Sections */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Section title="Company" icon={<Building2 size={16} />}>
                            <Row label="TIN" value={client.tin_number} />
                            <Row label="Business License" value={client.business_license_no} />
                            <Row label="Industry" value={client.industry} />
                            <Row label="Company Size" value={client.company_size} />
                            <Row label="Established" value={client.established_year?.toString()} />
                            <Row label="Website" value={client.website} />
                        </Section>

                        <Section title="Primary Contact" icon={<UserIcon size={16} />}>
                            <Row label="Name" value={client.contact_name} />
                            <Row label="Title" value={client.contact_title} />
                            <Row label="Email" value={client.contact_email} icon={<Mail size={12} />} />
                            <Row label="Phone" value={client.contact_phone} icon={<Phone size={12} />} />
                            <Row label="Alt Phone" value={client.contact_alt_phone} />
                        </Section>

                        <Section title="Address" icon={<MapPin size={16} />}>
                            <Row label="Address" value={client.address_line} />
                            <Row label="City" value={client.city} />
                            <Row label="Sub City" value={client.sub_city} />
                            <Row label="Woreda" value={client.woreda} />
                            <Row label="Country" value={client.country} />
                        </Section>

                        <Section title="Billing" icon={<CreditCard size={16} />}>
                            <Row label="Billing Email" value={client.billing_email} />
                            <Row label="Billing Phone" value={client.billing_phone} />
                            <Row label="Billing Address" value={client.billing_address} />
                            <Row label="Preferred Payment" value={client.preferred_payment} />
                            <Row label="Bank" value={client.bank_name} />
                            <Row label="Account Name" value={client.bank_account_name} />
                            <Row label="Account Number" value={client.bank_account_number} />
                        </Section>
                    </div>

                    {/* Documents — clickable */}
                    <Section title="Documents" icon={<FileText size={16} />} className="mt-6">
                        <div className="flex flex-wrap gap-3">
                            <a
                                href={client.has_license_doc ? `/client-management/${client.id}/documents/license_document` : '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => !client.has_license_doc && e.preventDefault()}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition ${
                                    client.has_license_doc
                                        ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-200 dark:hover:bg-green-900/60'
                                        : 'bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:text-gray-400'
                                }`}
                            >
                                {client.has_license_doc ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                Business License
                                {client.has_license_doc && <ExternalLink size={11} />}
                            </a>

                            <a
                                href={client.has_tin_doc ? `/client-management/${client.id}/documents/tin_document` : '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => !client.has_tin_doc && e.preventDefault()}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition ${
                                    client.has_tin_doc
                                        ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-200 dark:hover:bg-green-900/60'
                                        : 'bg-gray-100 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:text-gray-400'
                                }`}
                            >
                                {client.has_tin_doc ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                TIN Document
                                {client.has_tin_doc && <ExternalLink size={11} />}
                            </a>

                            {client.logo_url && (
                                <a
                                    href={`/client-management/${client.id}/documents/logo`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-200 dark:hover:bg-blue-900/60"
                                >
                                    <ExternalLink size={11} />
                                    Company Logo
                                </a>
                            )}
                        </div>
                    </Section>

                    {/* Admin notes */}
                    <Section title="Admin Notes" icon={<AlertCircle size={16} />} className="mt-6">
                        <textarea
                            rows={3}
                            className={inputClasses}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Internal notes about this client..."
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
            <Head title="Client Management" />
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