import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    UserSearch, Search, Eye, ArrowLeft, Save, Trash2,
    FileText, Mail, Phone, MapPin, Briefcase, Link as LinkIcon,
    Globe, Calendar, UserCheck, AlertCircle, Download,
    Users, UserPlus, Star, Award,
} from 'lucide-react';

// ---------- Types ----------
type Mode = 'list' | 'show';
type Status = 'new' | 'shortlisted' | 'interviewed' | 'rejected' | 'hired';

interface VacancyOption { id: number; title: string; }

interface ApplicationRow {
    id: number;
    vacancy_id: number;
    vacancy_title: string | null;
    full_name: string;
    email: string;
    phone: string;
    location: string | null;
    current_role: string | null;
    years_experience: number | null;
    cover_letter: string | null;
    cv_url: string;
    portfolio_url: string | null;
    linkedin_url: string | null;
    status: Status;
    admin_notes: string | null;
    reviewed_at: string | null;
    reviewed_by_user?: { id: number; name: string } | null;
    created_at: string;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface Stats {
    total: number;
    new: number;
    shortlisted: number;
    interviewed: number;
    rejected: number;
    hired: number;
    today: number;
    this_week: number;
}

interface Props {
    mode?: Mode;
    applications?: Paginated<ApplicationRow>;
    application?: ApplicationRow;
    vacancies?: VacancyOption[];
    statuses?: string[];
    stats?: Stats;
    filters?: {
        search?: string;
        status?: string;
        vacancy_id?: number | string;
        from_date?: string;
        to_date?: string;
    };
}

// ---------- Style ----------
const containerClasses = 'p-3 sm:p-4 md:p-6 max-w-7xl mx-auto';
const cardClasses = 'bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 sm:p-4 md:p-6';
const inputClasses =
    'w-full min-w-0 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClasses = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
const btnPrimary =
    'inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition disabled:opacity-50 text-sm';
const btnSecondary =
    'inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md transition text-sm';
const btnView =
    'inline-flex items-center justify-center gap-2 px-2.5 py-1.5 bg-gray-500 hover:bg-gray-600 text-white rounded-md transition';
const btnDanger =
    'inline-flex items-center justify-center gap-2 px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition';
const btnExport =
    'inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition text-sm whitespace-nowrap';

const csrfToken = () => (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

const statusStyles: Record<Status, string> = {
    new:         'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
    shortlisted: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
    interviewed: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
    rejected:    'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    hired:       'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
};

// ---------- Stat Card ----------
function StatCard({
    label,
    value,
    sub,
    icon: Icon,
    tone = 'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-200',
    accent = '',
}: {
    label: string;
    value: string | number;
    sub?: string;
    icon: React.ElementType;
    tone?: string;
    accent?: string;
}) {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 sm:p-4">
            <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {label}
                </span>
                <span className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg ${tone}`}>
                    <Icon size={14} />
                </span>
            </div>
            <div className={`text-xl sm:text-2xl font-bold tabular-nums ${accent}`}>{value}</div>
            {sub && <p className="mt-1 text-[11px] sm:text-xs text-gray-500 dark:text-gray-400">{sub}</p>}
        </div>
    );
}

// ---------- Component ----------
export default function VacancyApplicationsIndex({
    mode = 'list',
    applications,
    application,
    vacancies = [],
    statuses = [],
    stats,
    filters = {},
}: Props) {
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const swalDark = { background: isDark ? '#1f2937' : '#fff', color: isDark ? '#f3f4f6' : '#111827' };

    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState<Status>((application?.status as Status) || 'new');
    const [notes, setNotes] = useState(application?.admin_notes || '');
    const [processing, setProcessing] = useState(false);

    const [fromDate, setFromDate] = useState(filters.from_date || '');
    const [toDate, setToDate] = useState(filters.to_date || '');

    // ---------- Actions ----------
    const applyFilters = (overrides: Record<string, any> = {}) => {
        const query = {
            ...filters,
            search: search || undefined,
            from_date: fromDate || undefined,
            to_date: toDate || undefined,
            ...overrides,
        };
        router.get('/vacancy-applications', query, { preserveState: true });
    };

    const exportCsv = () => {
        const query = new URLSearchParams({
            search: search || '',
            status: filters.status || '',
            vacancy_id: filters.vacancy_id ? String(filters.vacancy_id) : '',
            from_date: fromDate || '',
            to_date: toDate || '',
        }).toString();
        window.open(`/vacancy-applications/export?${query}`, '_blank');
    };

    const updateStatus = async () => {
        if (!application) return;
        setProcessing(true);
        try {
            const res = await fetch(`/vacancy-applications/${application.id}/status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken(),
                    Accept: 'application/json',
                },
                body: JSON.stringify({ _method: 'PUT', status, admin_notes: notes }),
            });

            if (!res.ok) throw new Error('Update failed');

            Swal.fire({ icon: 'success', title: 'Updated', timer: 1000, showConfirmButton: false, ...swalDark });
            router.reload();
        } catch (err: any) {
            Swal.fire({ icon: 'error', title: 'Error', text: err.message, ...swalDark });
        } finally {
            setProcessing(false);
        }
    };

    const deleteApplication = (app: ApplicationRow) => {
        Swal.fire({
            icon: 'warning',
            title: 'Delete Application?',
            text: `Application from ${app.full_name} will be permanently deleted.`,
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            confirmButtonText: 'Delete',
            ...swalDark,
        }).then(async (res) => {
            if (!res.isConfirmed) return;
            const req = await fetch(`/vacancy-applications/${app.id}`, {
                method: 'DELETE',
                headers: { 'X-CSRF-TOKEN': csrfToken(), Accept: 'application/json' },
            });
            if (req.ok || req.redirected) {
                Swal.fire({ icon: 'success', title: 'Deleted', timer: 1000, showConfirmButton: false, ...swalDark });
                router.get('/vacancy-applications');
            } else {
                Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to delete.', ...swalDark });
            }
        });
    };

    // ============================================================
    // LIST
    // ============================================================
    const renderList = () => (
        <div className={containerClasses}>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <UserSearch size={22} className="shrink-0" />
                    <span className="truncate">Vacancy Applications</span>
                </h1>
                <button className={`${btnExport} w-full sm:w-auto`} onClick={exportCsv}>
                    <Download size={18} /> Export CSV
                </button>
            </div>

            {/* Stat cards */}
            {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                    <StatCard
                        label="Total"
                        value={stats.total}
                        sub={`${stats.today} today • ${stats.this_week} this week`}
                        icon={Users}
                        tone="bg-slate-100 text-slate-600 dark:bg-slate-950/40 dark:text-slate-300"
                    />
                    <StatCard
                        label="New"
                        value={stats.new}
                        sub="Awaiting review"
                        icon={UserPlus}
                        tone="bg-blue-100 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300"
                        accent="text-blue-600 dark:text-blue-400"
                    />
                    <StatCard
                        label="In Progress"
                        value={stats.shortlisted + stats.interviewed}
                        sub={`${stats.shortlisted} shortlisted • ${stats.interviewed} interviewed`}
                        icon={Star}
                        tone="bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
                        accent="text-amber-600 dark:text-amber-400"
                    />
                    <StatCard
                        label="Hired"
                        value={stats.hired}
                        sub={`${stats.rejected} rejected`}
                        icon={Award}
                        tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300"
                        accent="text-emerald-600 dark:text-emerald-400"
                    />
                </div>
            )}

            {/* Filters */}
            <div className={`${cardClasses} mb-4`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                    <div className="relative sm:col-span-2 lg:col-span-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                        <input
                            type="text"
                            placeholder="Search name, email, phone..."
                            className={`${inputClasses} pl-10`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                        />
                    </div>

                    <select
                        className={`${inputClasses} lg:col-span-2`}
                        value={filters.status || ''}
                        onChange={(e) => applyFilters({ status: e.target.value || undefined })}
                    >
                        <option value="">All Statuses</option>
                        {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>

                    <select
                        className={`${inputClasses} lg:col-span-3`}
                        value={filters.vacancy_id || ''}
                        onChange={(e) => applyFilters({ vacancy_id: e.target.value || undefined })}
                    >
                        <option value="">All Vacancies</option>
                        {vacancies.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
                    </select>

                    <div className="grid grid-cols-2 gap-2 lg:col-span-3">
                        <div className="min-w-0">
                            <label className="block text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1 lg:sr-only">
                                From
                            </label>
                            <input
                                type="date"
                                className={`${inputClasses} text-xs sm:text-sm`}
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                title="From Date"
                            />
                        </div>
                        <div className="min-w-0">
                            <label className="block text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1 lg:sr-only">
                                To
                            </label>
                            <input
                                type="date"
                                className={`${inputClasses} text-xs sm:text-sm`}
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                title="To Date"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col xs:flex-row gap-2 mt-3">
                    <button className={`${btnPrimary} w-full xs:w-auto`} onClick={() => applyFilters()}>
                        Apply Filters
                    </button>
                    <button
                        className={`${btnSecondary} w-full xs:w-auto`}
                        onClick={() => {
                            setSearch('');
                            setFromDate('');
                            setToDate('');
                            router.get('/vacancy-applications');
                        }}
                    >
                        Reset
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className={`${cardClasses} !p-0 overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-900">
                            <tr>
                                {['Applicant', 'Vacancy', 'Contact', 'Exp.', 'Date', 'Status', 'Actions'].map((h) => (
                                    <th
                                        key={h}
                                        className="px-3 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase whitespace-nowrap"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {applications?.data?.length ? (
                                applications.data.map((app) => (
                                    <tr key={app.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-3 sm:px-4 py-2 text-sm">
                                            <div className="font-medium text-gray-900 dark:text-gray-100">{app.full_name}</div>
                                            {app.current_role && <div className="text-xs text-gray-500">{app.current_role}</div>}
                                        </td>
                                        <td className="px-3 sm:px-4 py-2 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">{app.vacancy_title || '—'}</td>
                                        <td className="px-3 sm:px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                                            <div className="truncate max-w-[180px]">{app.email}</div>
                                            <div className="text-xs text-gray-500">{app.phone}</div>
                                        </td>
                                        <td className="px-3 sm:px-4 py-2 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                            {app.years_experience !== null ? `${app.years_experience} yrs` : '—'}
                                        </td>
                                        <td className="px-3 sm:px-4 py-2 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                            {new Date(app.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-3 sm:px-4 py-2 text-sm">
                                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs whitespace-nowrap ${statusStyles[app.status]}`}>
                                                {app.status}
                                            </span>
                                        </td>
                                        <td className="px-3 sm:px-4 py-2 text-sm">
                                            <div className="flex gap-1.5">
                                                <button className={btnView} onClick={() => router.get(`/vacancy-applications/${app.id}`)} title="View Details">
                                                    <Eye size={14} />
                                                </button>
                                                <button
                                                    className="inline-flex items-center justify-center gap-2 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition"
                                                    onClick={() => window.open(app.cv_url, '_blank')}
                                                    title="View CV"
                                                >
                                                    <FileText size={14} />
                                                </button>
                                                <button className={btnDanger} onClick={() => deleteApplication(app)} title="Delete">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                        No applications found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {applications?.links && applications.links.length > 3 && (
                <div className="flex flex-wrap justify-center gap-1 mt-4">
                    {applications.links.map((link, i) => (
                        <button
                            key={i}
                            disabled={!link.url}
                            onClick={() => link.url && router.get(link.url)}
                            className={`px-2.5 sm:px-3 py-1 rounded text-xs sm:text-sm ${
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
    );

    // ============================================================
    // SHOW
    // ============================================================
    const renderShow = () => {
        if (!application) return null;

        return (
            <div className={containerClasses}>
                <button className={`${btnSecondary} mb-4`} onClick={() => router.get('/vacancy-applications')}>
                    <ArrowLeft size={16} /> Back to List
                </button>

                <div className={cardClasses}>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap justify-between items-start gap-4 mb-6">
                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <UserSearch size={22} className="shrink-0" /> {application.full_name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-600 dark:text-gray-400">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs ${statusStyles[application.status]}`}>{application.status}</span>
                                <span className="flex items-center gap-1"><Calendar size={14} /> Applied {new Date(application.created_at).toLocaleString()}</span>
                                {application.reviewed_by_user && (
                                    <span className="flex items-center gap-1"><UserCheck size={14} /> Reviewed by {application.reviewed_by_user.name}</span>
                                )}
                            </div>
                        </div>
                        <a
                            href={application.cv_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition w-full sm:w-auto"
                        >
                            <FileText size={16} /> View CV
                        </a>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div className="space-y-3">
                            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 uppercase border-b border-gray-200 dark:border-gray-700 pb-2">Contact Information</h2>
                            <div className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300 break-all">
                                <Mail size={14} className="text-gray-400 shrink-0 mt-0.5" /> {application.email}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <Phone size={14} className="text-gray-400 shrink-0" /> {application.phone}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <MapPin size={14} className="text-gray-400 shrink-0" /> {application.location || '—'}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 uppercase border-b border-gray-200 dark:border-gray-700 pb-2">Professional Details</h2>
                            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <Briefcase size={14} className="text-gray-400 shrink-0" /> {application.current_role || '—'}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <FileText size={14} className="text-gray-400 shrink-0" /> {application.years_experience ? `${application.years_experience} years experience` : '—'}
                            </div>
                            {application.portfolio_url && (
                                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                    <Globe size={14} className="text-gray-400 shrink-0" />
                                    <a href={application.portfolio_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate">Portfolio</a>
                                </div>
                            )}
                            {application.linkedin_url && (
                                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                    <LinkIcon size={14} className="text-gray-400 shrink-0" />
                                    <a href={application.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate">LinkedIn</a>
                                </div>
                            )}
                        </div>
                    </div>

                    {application.cover_letter && (
                        <div className="mb-8">
                            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 uppercase border-b border-gray-200 dark:border-gray-700 pb-2 mb-3">Cover Letter</h2>
                            <div className="p-4 rounded-md bg-gray-50 dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-line break-words">
                                {application.cover_letter}
                            </div>
                        </div>
                    )}

                    <div className="p-4 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                        <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 uppercase mb-3 flex items-center gap-2">
                            <AlertCircle size={16} /> Admin Review
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className={labelClasses}>Status</label>
                                <select className={inputClasses} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                                    {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className={labelClasses}>Admin Notes</label>
                                <textarea rows={2} className={inputClasses} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal notes..." />
                            </div>
                        </div>
                        <div className="mt-3 flex flex-col xs:flex-row gap-2">
                            <button className={`${btnPrimary} w-full xs:w-auto`} onClick={updateStatus} disabled={processing}>
                                <Save size={16} /> {processing ? 'Saving…' : 'Save Changes'}
                            </button>
                            <button className={`${btnDanger} w-full xs:w-auto`} onClick={() => deleteApplication(application)}>
                                <Trash2 size={16} /> Delete Application
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <AppLayout>
            <Head title="Vacancy Applications" />
            {mode === 'list' && renderList()}
            {mode === 'show' && renderShow()}
        </AppLayout>
    );
}