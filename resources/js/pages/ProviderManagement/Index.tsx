import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Search,
    Eye,
    Trash2,
    CheckCircle2,
    Clock,
    XCircle,
    FileText,
    CreditCard,
    ShieldAlert,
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

export default function ProviderManagementIndex({
    providers,
    filters,
    stats,
}: Props) {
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
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'Error',
                text: flash.error,
                showConfirmButton: false,
                timer: 3500,
            });
        }
    }, [flash?.success, flash?.error]);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get(
            '/provider-management',
            { ...filters, ...patch },
            { preserveScroll: true, replace: true },
        );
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

        router.post(
            `/provider-management/${p.id}/approve`,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Approved!',
                        text: `${p.name} has been approved.`,
                        confirmButtonColor: '#16a34a',
                        timer: 2000,
                        timerProgressBar: true,
                    }),
            },
        );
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

        router.post(
            `/provider-management/${p.id}/reject`,
            { rejection_reason: reason },
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Rejected',
                        text: `${p.name}'s application has been rejected.`,
                        confirmButtonColor: '#16a34a',
                        timer: 2000,
                        timerProgressBar: true,
                    }),
            },
        );
    };

    const destroy = async (p: ProviderRow) => {
        const result = await Swal.fire({
            title: 'Delete this provider?',
            html: `<p class="text-sm">This will permanently remove <b>${p.name}</b> and all their documents.</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
            focusCancel: true,
        });
        if (!result.isConfirmed) return;

        router.delete(`/provider-management/${p.id}`, {
            preserveScroll: true,
            onSuccess: () =>
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted',
                    timer: 1800,
                    showConfirmButton: false,
                }),
        });
    };

    return (
        <AppLayout
            breadcrumbs={[{ title: 'Provider Management', href: '/provider-management' }]}
        >
            <Head title="Provider Management" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-semibold">Provider Management</h1>
                    <p className="text-sm text-muted-foreground">
                        Review, approve, and manage service providers.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    {[
                        { label: 'Total',         value: stats.total,        color: 'text-foreground' },
                        { label: 'Pending',       value: stats.pending,      color: 'text-yellow-600' },
                        { label: 'Under Review',  value: stats.under_review, color: 'text-blue-600' },
                        { label: 'Approved',      value: stats.approved,     color: 'text-green-600' },
                        { label: 'Rejected',      value: stats.rejected,     color: 'text-red-600' },
                    ].map((s) => (
                        <div key={s.label} className="rounded-lg border p-4">
                            <p className="text-xs text-muted-foreground">{s.label}</p>
                            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        </div>
                    ))}
                </div>

                {/* Filters */}
                <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-4">
                    <form
                        className="relative md:col-span-2"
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

                {/* Table */}
                <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Provider</th>
                                <th className="px-4 py-3 text-left">Service</th>
                                <th className="px-4 py-3 text-left">Readiness</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {providers.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-16 text-center text-muted-foreground"
                                    >
                                        No providers found.
                                    </td>
                                </tr>
                            ) : (
                                providers.data.map((p) => (
                                    <tr key={p.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">
                                                    {p.name ?? '—'}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {p.email ?? '—'}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {p.id_type?.toUpperCase() ?? '—'} ·{' '}
                                                    {p.id_number ?? '—'}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="min-w-0">
                                                <p className="truncate">
                                                    {p.service?.title ?? '—'}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {p.sub_city ?? '—'}, {p.city ?? '—'}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-col gap-1 text-xs">
                                                <span className="inline-flex items-center gap-1">
                                                    <FileText className="h-3.5 w-3.5" />
                                                    {p.documents_count} docs
                                                </span>
                                                <span
                                                    className={`inline-flex items-center gap-1 ${
                                                        p.payment_ready
                                                            ? 'text-green-600'
                                                            : 'text-muted-foreground'
                                                    }`}
                                                >
                                                    <CreditCard className="h-3.5 w-3.5" />
                                                    {p.payment_ready
                                                        ? 'Payment ready'
                                                        : 'No payment'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge status={p.status} />
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <Link
                                                    href={`/provider-management/${p.id}`}
                                                >
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        title="View"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                                {p.status !== 'approved' && (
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
                                                {p.status !== 'rejected' && (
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
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    title="Delete"
                                                    className="text-red-500 hover:text-red-700"
                                                    onClick={() => destroy(p)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {providers.last_page > 1 && (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                            Showing{' '}
                            <span className="font-medium text-foreground">
                                {providers.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-medium text-foreground">
                                {providers.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
                                {providers.total}
                            </span>{' '}
                            providers
                        </p>

                        <div className="flex flex-wrap justify-center gap-1">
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

function StatusBadge({ status }: { status: ProviderStatus }) {
    const map: Record<ProviderStatus, { label: string; cls: string; icon: typeof Clock }> = {
        pending:      { label: 'Pending',      cls: 'bg-yellow-100 text-yellow-800', icon: Clock },
        under_review: { label: 'Under Review', cls: 'bg-blue-100 text-blue-800',     icon: ShieldAlert },
        approved:     { label: 'Approved',     cls: 'bg-green-100 text-green-800',   icon: CheckCircle2 },
        rejected:     { label: 'Rejected',     cls: 'bg-red-100 text-red-800',       icon: XCircle },
    };
    const cfg = map[status] ?? map.pending;
    const Icon = cfg.icon;
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${cfg.cls}`}
        >
            <Icon className="h-3 w-3" />
            {cfg.label}
        </span>
    );
}