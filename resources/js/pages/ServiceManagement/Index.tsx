import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Star, Search, CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

interface ServiceRow {
    id: number;
    title: string;
    slug: string;
    description: string;
    featured_image_url: string | null;
    category: { id: number; name: string } | null;
    price: number | null;
    price_type: string | null;
    is_featured: boolean;
    sort_order: number;
    status: boolean;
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
    services: Paginated<ServiceRow>;
    filters: {
        search: string;
        status: string;
        category: string | null;
        sort: string;
    };
    categories: { id: number; name: string }[];
    stats: { total: number; active: number; inactive: number; featured: number };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function ServiceIndex({
    services,
    filters,
    categories,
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
                confirmButtonText: 'OK',
                confirmButtonColor: '#16a34a',
                timer: 2500,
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
                timerProgressBar: true,
            });
        }
    }, [flash?.success, flash?.error]);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get(
            '/service-management',
            { ...filters, ...patch },
            { preserveScroll: true, replace: true },
        );
    };

    const destroy = async (service: ServiceRow) => {
        const result = await Swal.fire({
            title: 'Delete this service?',
            text: `"${service.title}" will be permanently removed.`,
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

        router.delete(`/service-management/${service.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted!',
                    text: 'The service has been removed.',
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#16a34a',
                    timer: 2000,
                    timerProgressBar: true,
                });
            },
            onError: () => {
                Swal.fire({
                    icon: 'error',
                    title: 'Delete failed',
                    text: 'Could not delete the service. Please try again.',
                });
            },
        });
    };

    return (
        <AppLayout
            breadcrumbs={[{ title: 'Service Management', href: '/service-management' }]}
        >
            <Head title="Service Management" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Service Management</h1>
                        <p className="text-sm text-muted-foreground">
                            Create, edit, and manage your services.
                        </p>
                    </div>
                    <Link href="/service-management/create">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            New Service
                        </Button>
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        { label: 'Total', value: stats.total },
                        { label: 'Active', value: stats.active },
                        { label: 'Inactive', value: stats.inactive },
                        { label: 'Featured', value: stats.featured },
                    ].map((s) => (
                        <div key={s.label} className="rounded-lg border p-4">
                            <p className="text-xs text-muted-foreground">{s.label}</p>
                            <p className="text-2xl font-bold">{s.value}</p>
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
                            placeholder="Search by title, slug, description…"
                            className="pl-9"
                        />
                    </form>

                    <select
                        value={filters.status}
                        onChange={(e) => applyFilters({ status: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <select
                        value={filters.sort}
                        onChange={(e) => applyFilters({ sort: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="order">Sort order</option>
                        <option value="latest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="title">Title A–Z</option>
                        <option value="price">Highest price</option>
                    </select>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Service</th>
                                <th className="px-4 py-3 text-left">Category</th>
                                <th className="px-4 py-3 text-left">Price</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {services.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-16 text-center text-muted-foreground"
                                    >
                                        No services found. Create your first service.
                                    </td>
                                </tr>
                            ) : (
                                services.data.map((s) => (
                                    <tr key={s.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {s.featured_image_url ? (
                                                    <img
                                                        src={s.featured_image_url}
                                                        className="h-10 w-16 rounded object-cover"
                                                    />
                                                ) : (
                                                    <div className="h-10 w-16 rounded bg-muted" />
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">
                                                        {s.is_featured && (
                                                            <Star className="mr-1 inline h-3 w-3 fill-yellow-500 text-yellow-500" />
                                                        )}
                                                        {s.title}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        /{s.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {s.category?.name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {s.price !== null
                                                ? `${Number(s.price).toFixed(2)} ${
                                                      s.price_type
                                                          ? `/ ${s.price_type}`
                                                          : ''
                                                  }`
                                                : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {s.status ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-700">
                                                    <XCircle className="h-3 w-3" />
                                                    Inactive
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <Link
                                                    href={`/service-management/${s.id}/edit`}
                                                >
                                                    <Button variant="ghost" size="sm">
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => destroy(s)}
                                                    className="text-red-500 hover:text-red-700"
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
                {services.last_page > 1 && (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                            Showing{' '}
                            <span className="font-medium text-foreground">
                                {services.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-medium text-foreground">
                                {services.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
                                {services.total}
                            </span>{' '}
                            results
                        </p>

                        <div className="flex flex-wrap justify-center gap-1">
                            {services.links.map((link, i) => {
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