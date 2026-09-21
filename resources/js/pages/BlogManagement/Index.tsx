import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Star, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

interface BlogRow {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    featured_image_url: string | null;
    category: { id: number; name: string } | null;
    author: { id: number; name: string } | null;
    status: 'draft' | 'published' | 'archived';
    is_featured: boolean;
    views: number;
    read_time: number;
    published_at: string | null;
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
    blogs: Paginated<BlogRow>;
    filters: {
        search: string;
        status: string;
        category: string | null;
        sort: string;
    };
    categories: { id: number; name: string }[];
    stats: { total: number; published: number; drafts: number; featured: number };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function BlogIndex({ blogs, filters, categories, stats }: Props) {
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
            '/blog-management',
            { ...filters, ...patch },
            { preserveScroll: true, replace: true },
        );
    };

    const destroy = async (blog: BlogRow) => {
        const result = await Swal.fire({
            title: 'Delete this blog?',
            text: `"${blog.title}" will be permanently removed.`,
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

        router.delete(`/blog-management/${blog.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted!',
                    text: 'The blog post has been removed.',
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
                    text: 'Could not delete the blog post. Please try again.',
                });
            },
        });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Blog Management', href: '/blog-management' }]}>
            <Head title="Blog Management" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Blog Management</h1>
                        <p className="text-sm text-muted-foreground">
                            Create, edit, publish, and manage your blog posts.
                        </p>
                    </div>
                    <Link href="/blog-management/create">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            New Blog Post
                        </Button>
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        { label: 'Total', value: stats.total },
                        { label: 'Published', value: stats.published },
                        { label: 'Drafts', value: stats.drafts },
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
                            placeholder="Search by title, slug, excerpt…"
                            className="pl-9"
                        />
                    </form>

                    <select
                        value={filters.status}
                        onChange={(e) => applyFilters({ status: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="all">All statuses</option>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                    </select>

                    <select
                        value={filters.sort}
                        onChange={(e) => applyFilters({ sort: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="latest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="title">Title A–Z</option>
                        <option value="views">Most viewed</option>
                    </select>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Blog</th>
                                <th className="px-4 py-3 text-left">Category</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-right">Views</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {blogs.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-16 text-center text-muted-foreground"
                                    >
                                        No blogs found. Create your first blog post.
                                    </td>
                                </tr>
                            ) : (
                                blogs.data.map((b) => (
                                    <tr key={b.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {b.featured_image_url ? (
                                                    <img
                                                        src={b.featured_image_url}
                                                        className="h-10 w-16 rounded object-cover"
                                                    />
                                                ) : (
                                                    <div className="h-10 w-16 rounded bg-muted" />
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">
                                                        {b.is_featured && (
                                                            <Star className="mr-1 inline h-3 w-3 fill-yellow-500 text-yellow-500" />
                                                        )}
                                                        {b.title}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        /{b.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {b.category?.name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge status={b.status} />
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {b.views}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <Link
                                                    href={`/blog-management/${b.id}/edit`}
                                                >
                                                    <Button variant="ghost" size="sm">
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => destroy(b)}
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

                {/* ✅ Fixed Pagination */}
                {blogs.last_page > 1 && (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                            Showing{' '}
                            <span className="font-medium text-foreground">
                                {blogs.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-medium text-foreground">
                                {blogs.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
                                {blogs.total}
                            </span>{' '}
                            results
                        </p>

                        <div className="flex flex-wrap justify-center gap-1">
                            {blogs.links.map((link, i) => {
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

function StatusBadge({ status }: { status: string }) {
    const map: Record<string, string> = {
        draft: 'bg-yellow-100 text-yellow-800',
        published: 'bg-green-100 text-green-800',
        archived: 'bg-gray-200 text-gray-700',
    };
    return (
        <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                map[status] ?? 'bg-muted'
            }`}
        >
            {status}
        </span>
    );
}