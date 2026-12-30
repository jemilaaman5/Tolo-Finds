import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Briefcase, Plus, Pencil, Trash2, Search,
    CheckCircle2, XCircle, Tag,
} from 'lucide-react';

interface Service {
    id: number;
    custom_service_id: string;
    name: string;
    emoji: string | null;
    description: string | null;
    price_etb: number | null;
    price_label: string;
    category_id: number | null;
    category_name: string | null;
    is_active: boolean;
    created_at: string;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    services: Paginated<Service>;
    filters: { search: string; status: string; category: string | null };
    categories: { id: number; name: string }[];
    stats: { total: number; active: number; inactive: number };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function ProviderServicesIndex({ services, filters, categories, stats }: Props) {
    const [search, setSearch] = useState(filters.search);
    const { flash } = usePage<PageProps>().props;

    useEffect(() => {
        if (flash?.success) {
            Swal.fire({ icon: 'success', title: 'Success', text: flash.success, confirmButtonColor: '#16a34a', timer: 2200, timerProgressBar: true });
        }
        if (flash?.error) {
            Swal.fire({ icon: 'error', title: 'Error', text: flash.error, confirmButtonColor: '#dc2626' });
        }
    }, [flash?.success, flash?.error]);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get('/provider-services', { ...filters, ...patch }, { preserveScroll: true, replace: true });
    };

    const destroy = async (s: Service) => {
        const result = await Swal.fire({
            title: 'Delete this service?',
            text: `"${s.name}" will be permanently removed.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            confirmButtonColor: '#dc2626',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;
        router.delete(`/provider-services/${s.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout>
            <Head title="My Services" />

            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                        <Briefcase size={24} className="text-green-600" />
                        <div>
                            <h1 className="text-2xl font-bold">My Services</h1>
                            <p className="text-sm text-muted-foreground">Services you provide to customers.</p>
                        </div>
                    </div>
                    <Link href="/provider-services/create">
                        <button className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">
                            <Plus size={16} /> Add Service
                        </button>
                    </Link>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    {[
                        { label: 'Total',    value: stats.total,    icon: Briefcase },
                        { label: 'Active',   value: stats.active,   icon: CheckCircle2 },
                        { label: 'Inactive', value: stats.inactive, icon: XCircle },
                    ].map((s) => {
                        const Icon = s.icon;
                        return (
                            <div key={s.label} className="rounded-lg border bg-card p-3">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Icon size={12} /> {s.label}
                                </div>
                                <div className="mt-1 text-2xl font-bold">{s.value}</div>
                            </div>
                        );
                    })}
                </div>

                <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-3">
                    <form className="relative" onSubmit={(e) => { e.preventDefault(); applyFilters({ search }); }}>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search services…"
                            className="w-full rounded-md border bg-background px-3 py-2 pl-9 text-sm"
                        />
                    </form>

                    <select value={filters.status} onChange={(e) => applyFilters({ status: e.target.value })} className="rounded-md border bg-background px-3 py-2 text-sm">
                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <select value={filters.category ?? ''} onChange={(e) => applyFilters({ category: e.target.value || null })} className="rounded-md border bg-background px-3 py-2 text-sm">
                        <option value="">All categories</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>

                <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Service</th>
                                <th className="px-4 py-3 text-left">Category</th>
                                <th className="px-4 py-3 text-right">Price</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {services.data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-16 text-center text-muted-foreground">
                                        You haven't added any services yet.
                                    </td>
                                </tr>
                            ) : services.data.map((s) => (
                                <tr key={s.id} className="hover:bg-muted/30">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            {s.emoji && <span className="text-xl">{s.emoji}</span>}
                                            <div>
                                                <div className="font-medium">{s.name}</div>
                                                <div className="text-xs text-muted-foreground">{s.custom_service_id}</div>
                                                {s.description && (
                                                    <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{s.description}</div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        {s.category_name ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 font-medium text-blue-800">
                                                <Tag size={10} /> {s.category_name}
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right text-sm font-medium">{s.price_label}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                            s.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                                        }`}>
                                            {s.is_active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                            {s.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                            <Link href={`/provider-services/${s.id}/edit`}>
                                                <button className="rounded-md p-2 text-muted-foreground hover:bg-accent" title="Edit">
                                                    <Pencil size={14} />
                                                </button>
                                            </Link>
                                            <button onClick={() => destroy(s)} className="rounded-md p-2 text-red-500 hover:bg-accent" title="Delete">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {services.links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {services.links.map((link, i) => {
                            const label = link.label.replace('&laquo;', '«').replace('&raquo;', '»').replace('&hellip;', '…');
                            if (!link.url) return <span key={i} className="cursor-not-allowed rounded-md border px-3 py-1.5 text-sm opacity-50" dangerouslySetInnerHTML={{ __html: label }} />;
                            return (
                                <Link key={i} href={link.url} preserveScroll
                                    className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${link.active ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent'}`}
                                    dangerouslySetInnerHTML={{ __html: label }} />
                            );
                        })}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}