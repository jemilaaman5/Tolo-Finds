import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Search,
    Eye,
    CheckCircle2,
    XCircle,
    Clock,
    FileText,
    CreditCard,
    ShieldAlert,
    Building2,
    Mail,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

type ProviderStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

interface ProviderRow {
    id: number;
    status: ProviderStatus;
    name: string | null;
    email: string | null;
    id_type: string | null;
    id_number: string | null;
    city: string | null;
    sub_city: string | null;
    service: { id: number; title: string } | null;
    documents_count: number;
    payment_ready: boolean;
    submitted_at: string | null;
    approved_at: string | null;
    created_at: string;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
}

interface Props {
    providers: Paginated<ProviderRow>;
    filters: { search: string; status: string; sort: string };
    stats: {
        total: number;
        pending: number;
        under_review: number;
        approved: number;
        rejected: number;
    };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function ProviderManagementIndex({ providers, filters, stats }: Props) {
    const [search, setSearch] = useState(filters.search);
    const { flash } = usePage<PageProps>().props;

    useEffect(() => {
        if (flash?.success) {
            Swal.fire({
                icon: 'success',
                title: 'Success',
                text: flash.success,
                confirmButtonColor: '#16a34a',
                timer: 2200,
                timerProgressBar: true,
            });
        }
        if (flash?.error) {
            Swal.fire({
                icon: 'error',
                title: 'Cannot proceed',
                text: flash.error,
                confirmButtonColor: '#dc2626',
            });
        }
    }, [flash?.success, flash?.error]);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get('/provider-management', { ...filters, ...patch }, { preserveScroll: true, replace: true });
    };

    const approve = async (p: ProviderRow) => {
        const result = await Swal.fire({
            title: 'Approve this provider?',
            html: `<p class="text-sm"><b>${p.name}</b> will be able to receive bookings on TOLO Finds.</p>`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, approve',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#16a34a',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.post(`/provider-management/${p.id}/approve`, {}, {
            preserveScroll: true,
            onSuccess: () => {},
            onError: (errs) => {
                Swal.fire({
                    icon: 'error',
                    title: 'Cannot approve',
                    text: Object.values(errs)[0] ?? 'Only under-review applications can be approved.',
                });
            },
        });
    };

    const reject = async (p: ProviderRow) => {
        const { value: reason } = await Swal.fire({
            title: 'Reject application',
            html: `<p class="text-sm mb-3">Please tell <b>${p.name}</b> why their application is being rejected. This will be visible to them.</p>`,
            input: 'textarea',
            inputPlaceholder: 'e.g. The uploaded ID document is blurry. Please re-upload a clear photo.',
            inputAttributes: { rows: '5' },
            showCancelButton: true,
            confirmButtonText: 'Reject application',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
            inputValidator: (value) => {
                if (!value || value.trim().length < 10) {
                    return 'Please write at least 10 characters.';
                }
                return null;
            },
        });

        if (!reason) return;

        router.post(`/provider-management/${p.id}/reject`, { rejection_reason: reason }, {
            preserveScroll: true,
            onSuccess: () => {},
            onError: (errs) => {
                Swal.fire({
                    icon: 'error',
                    title: 'Cannot reject',
                    text: Object.values(errs)[0] ?? 'Only pending or under-review applications can be rejected.',
                });
            },
        });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Provider Management', href: '/provider-management' }]}>
            <Head title="Provider Management" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Provider Management</h1>
                        <p className="text-sm text-muted-foreground">
                            Review, approve, and manage service providers.
                        </p>
                    </div>
                </div>

                {/* Stats — clickable cards act as filters */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <StatCard
                        label="Total"
                        value={stats.total}
                        active={filters.status === 'all'}
                        onClick={() => applyFilters({ status: 'all' })}
                    />
                    <StatCard
                        label="Pending"
                        value={stats.pending}
                        tone="amber"
                        active={filters.status === 'pending'}
                        onClick={() => applyFilters({ status: 'pending' })}
                    />
                    <StatCard
                        label="Under Review"
                        value={stats.under_review}
                        tone="blue"
                        active={filters.status === 'under_review'}
                        onClick={() => applyFilters({ status: 'under_review' })}
                    />
                    <StatCard
                        label="Approved"
                        value={stats.approved}
                        tone="emerald"
                        active={filters.status === 'approved'}
                        onClick={() => applyFilters({ status: 'approved' })}
                    />
                    <StatCard
                        label="Rejected"
                        value={stats.rejected}
                        tone="rose"
                        active={filters.status === 'rejected'}
                        onClick={() => applyFilters({ status: 'rejected' })}
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 md:flex-row md:items-center">
                    <form
                        className="relative flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ search });
                        }}
                    >
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, email, ID number, or service…"
                            className="pl-9"
                        />
                    </form>

                    <div className="flex items-center gap-2">
                        <select
                            value={filters.status}
                            onChange={(e) => applyFilters({ status: e.target.value })}
                            className="rounded-md border bg-background px-3 py-2 text-sm"
                        >
                            <option value="all">All statuses</option>
                            <option value="pending">Pending</option>
                            <option value="under_review">Under Review</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>

                        <select
                            value={filters.sort}
                            onChange={(e) => applyFilters({ sort: e.target.value })}
                            className="rounded-md border bg-background px-3 py-2 text-sm"
                        >
                            <option value="latest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="name">By ID number</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium">Provider</th>
                                    <th className="px-4 py-3 text-left font-medium">Service</th>
                                    <th className="px-4 py-3 text-left font-medium">Readiness</th>
                                    <th className="px-4 py-3 text-left font-medium">Status</th>
                                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {providers.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-20 text-center">
                                            <div className="mx-auto max-w-sm">
                                                <ShieldAlert className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                                                <p className="text-sm text-muted-foreground">
                                                    No providers found for the selected filters.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    providers.data.map((p) => (
                                        <tr key={p.id} className="hover:bg-muted/40">
                                            <td className="px-4 py-3 align-top">
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">{p.name ?? '—'}</p>
                                                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                                                        <Mail className="h-3 w-3" />
                                                        {p.email ?? '—'}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                        {p.id_type?.toUpperCase() ?? '—'} · {p.id_number ?? '—'}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="min-w-0">
                                                    <p className="truncate">{p.service?.title ?? '—'}</p>
                                                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                                                        <Building2 className="h-3 w-3" />
                                                        {p.sub_city ?? '—'}, {p.city ?? '—'}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="flex flex-col gap-1 text-xs">
                                                    <span className="inline-flex items-center gap-1">
                                                        <FileText className="h-3.5 w-3.5" />
                                                        {p.documents_count} docs
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 ${
                                                            p.payment_ready ? 'text-green-600' : 'text-muted-foreground'
                                                        }`}
                                                    >
                                                        <CreditCard className="h-3.5 w-3.5" />
                                                        {p.payment_ready ? 'Payment ready' : 'No payment'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <StatusBadge status={p.status} />
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="flex justify-end gap-1">
                                                    <Link href={`/provider-management/${p.id}`}>
                                                        <Button variant="ghost" size="sm" title="View details">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </Link>

                                                    {/* Approve: only under_review */}
                                                    {p.status === 'under_review' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            title="Approve"
                                                            className="text-green-600 hover:text-green-700"
                                                            onClick={() => approve(p)}
                                                        >
                                                            <CheckCircle2 className="h-4 w-4" />
                                                        </Button>
                                                    )}

                                                    {/* Reject: pending or under_review */}
                                                    {(p.status === 'pending' || p.status === 'under_review') && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            title="Reject"
                                                            className="text-orange-600 hover:text-orange-700"
                                                            onClick={() => reject(p)}
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                {providers.last_page > 1 && (
                    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                        <p className="text-xs text-muted-foreground">
                            Showing <span className="font-medium text-foreground">{providers.from ?? 0}</span> to{' '}
                            <span className="font-medium text-foreground">{providers.to ?? 0}</span> of{' '}
                            <span className="font-medium text-foreground">{providers.total}</span> providers
                        </p>

                        <div className="flex items-center gap-1">
                            {providers.links.map((link, i) => {
                                const label = link.label
                                    .replace('&laquo;', '«')
                                    .replace('&raquo;', '»')
                                    .replace('&hellip;', '…');

                                if (!link.url) {
                                    return (
                                        <span
                                            key={i}
                                            className="cursor-not-allowed rounded-md border px-3 py-1.5 text-sm opacity-50"
                                            dangerouslySetInnerHTML={{ __html: label }}
                                        />
                                    );
                                }

                                return (
                                    <Link
                                        key={i}
                                        href={link.url}
                                        preserveScroll
                                        preserveState
                                        className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                                            link.active
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'hover:bg-accent'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: label }}
                                    />
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

/* ─── Small pieces ─── */

function StatCard({
    label,
    value,
    tone = 'default',
    active,
    onClick,
}: {
    label: string;
    value: number;
    tone?: 'default' | 'amber' | 'blue' | 'emerald' | 'rose';
    active?: boolean;
    onClick?: () => void;
}) {
    const tones: Record<string, string> = {
        default: 'text-foreground',
        amber:   'text-amber-600',
        blue:    'text-blue-600',
        emerald: 'text-emerald-600',
        rose:    'text-rose-600',
    };
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-xl border p-4 text-left transition ${
                active
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border bg-card hover:border-primary/40'
            }`}
        >
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
        </button>
    );
}

function StatusBadge({ status }: { status: ProviderStatus }) {
    const map: Record<ProviderStatus, { label: string; cls: string; icon: typeof Clock }> = {
        pending:      { label: 'Pending',      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',     icon: Clock },
        under_review: { label: 'Under Review', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300',         icon: ShieldAlert },
        approved:     { label: 'Approved',     cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300', icon: CheckCircle2 },
        rejected:     { label: 'Rejected',     cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300',           icon: XCircle },
    };
    const cfg = map[status] ?? map.pending;
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.cls}`}>
            <Icon className="h-3 w-3" />
            {cfg.label}
        </span>
    );
}