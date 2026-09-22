import React, { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Megaphone, Plus, Pencil, Trash2, Search, Eye, MousePointerClick,
    CheckCircle2, XCircle, ExternalLink,
} from 'lucide-react';

interface Ad {
    id: number;
    title: string;
    slug: string;
    description: string;
    image: string | null;
    image_url: string | null;
    video_url: string | null;
    link_url: string | null;
    cta_text: string | null;
    placement: string;
    target_audience: string;
    starts_at: string | null;
    ends_at: string | null;
    sort_order: number;
    is_active: boolean;
    impressions: number;
    clicks: number;
    creator: { id: number; name: string } | null;
    created_at: string;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    advertisements: Paginated<Ad>;
    filters: { search: string; status: string; placement: string; sort: string };
    placements: string[];
    audiences: string[];
    stats: {
        total: number;
        active: number;
        inactive: number;
        impressions: number;
        clicks: number;
    };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function AdvertisementIndex({ advertisements, filters, placements, stats }: Props) {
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
        router.get('/advertisement', { ...filters, ...patch }, { preserveScroll: true, replace: true });
    };

    const destroy = async (ad: Ad) => {
        const result = await Swal.fire({
            title: 'Delete this advertisement?',
            text: `"${ad.title}" will be permanently removed.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            confirmButtonColor: '#dc2626',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.delete(`/advertisement/${ad.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout>
            <Head title="Advertisement" />

            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                        <Megaphone size={24} className="text-green-600" />
                        <div>
                            <h1 className="text-2xl font-bold">Advertisements</h1>
                            <p className="text-sm text-muted-foreground">
                                Manage promotional banners shown across the website.
                            </p>
                        </div>
                    </div>
                    <Link href="/advertisement/create">
                        <button className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">
                            <Plus size={16} /> New Advertisement
                        </button>
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {[
                        { label: 'Total',       value: stats.total,       icon: Megaphone },
                        { label: 'Active',      value: stats.active,      icon: CheckCircle2 },
                        { label: 'Inactive',    value: stats.inactive,    icon: XCircle },
                        { label: 'Impressions', value: stats.impressions, icon: Eye },
                        { label: 'Clicks',      value: stats.clicks,      icon: MousePointerClick },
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

                <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-4">
                    <form
                        className="relative md:col-span-2"
                        onSubmit={(e) => { e.preventDefault(); applyFilters({ search }); }}
                    >
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by title, slug, description…"
                            className="w-full rounded-md border bg-background px-3 py-2 pl-9 text-sm"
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
                        value={filters.placement}
                        onChange={(e) => applyFilters({ placement: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="all">All placements</option>
                        {placements.map((p) => (
                            <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>
                        ))}
                    </select>
                </div>

                <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Banner</th>
                                <th className="px-4 py-3 text-left">Placement</th>
                                <th className="px-4 py-3 text-left">Schedule</th>
                                <th className="px-4 py-3 text-right">Stats</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {advertisements.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-16 text-center text-muted-foreground">
                                        No advertisements found. Create your first one.
                                    </td>
                                </tr>
                            ) : (
                                advertisements.data.map((ad) => (
                                    <tr key={ad.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {ad.image_url ? (
                                                    <img src={ad.image_url} alt="" className="h-10 w-16 rounded object-cover" />
                                                ) : (
                                                    <div className="flex h-10 w-16 items-center justify-center rounded bg-muted text-muted-foreground">
                                                        <Megaphone size={16} />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="truncate font-medium">{ad.title}</div>
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        /{ad.slug}
                                                        {ad.video_url && ' · video'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                                                {ad.placement.replace(/_/g, ' ')}
                                            </span>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                audience: {ad.target_audience}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {ad.starts_at || '—'} → {ad.ends_at || '—'}
                                        </td>
                                        <td className="px-4 py-3 text-right text-xs">
                                            <div className="flex items-center justify-end gap-1">
                                                <Eye size={12} /> {ad.impressions}
                                            </div>
                                            <div className="flex items-center justify-end gap-1 text-blue-600">
                                                <MousePointerClick size={12} /> {ad.clicks}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                                ad.is_active
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-gray-100 text-gray-700'
                                            }`}>
                                                {ad.is_active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                                {ad.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                {ad.link_url && (
                                                    <a
                                                        href={`/ad/${ad.id}/click`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                                                        title="Test click"
                                                    >
                                                        <ExternalLink size={14} />
                                                    </a>
                                                )}
                                                <Link href={`/advertisement/${ad.id}/edit`}>
                                                    <button className="rounded-md p-2 text-muted-foreground hover:bg-accent" title="Edit">
                                                        <Pencil size={14} />
                                                    </button>
                                                </Link>
                                                <button
                                                    onClick={() => destroy(ad)}
                                                    className="rounded-md p-2 text-red-500 hover:bg-accent"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {advertisements.links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {advertisements.links.map((link, i) => {
                            const label = link.label.replace('&laquo;', '«').replace('&raquo;', '»').replace('&hellip;', '…');
                            if (!link.url) {
                                return (
                                    <span key={i} className="cursor-not-allowed rounded-md border px-3 py-1.5 text-sm opacity-50" dangerouslySetInnerHTML={{ __html: label }} />
                                );
                            }
                            return (
                                <Link
                                    key={i}
                                    href={link.url}
                                    preserveScroll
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
                )}
            </div>
        </AppLayout>
    );
}