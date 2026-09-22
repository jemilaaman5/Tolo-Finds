import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Search,
    Mail,
    MailOpen,
    Eye,
    Reply,
    AlertTriangle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

type MessageStatus = 'new' | 'read' | 'replied' | 'closed' | 'spam';

interface MessageRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    subject: string | null;
    message: string;
    status: MessageStatus;
    is_read: boolean;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    replied_at: string | null;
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
    messages: Paginated<MessageRow>;
    filters: {
        search: string;
        status: string;
        sort: string;
    };
    stats: { total: number; unread: number; new: number; replied: number; spam: number };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function ContactMessagesIndex({ messages, filters, stats }: Props) {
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
                timerProgressBar: true,
            });
        }
    }, [flash?.success, flash?.error]);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get('/contact-messages', { ...filters, ...patch }, { preserveScroll: true, replace: true });
    };

    const markSpam = async (msg: MessageRow) => {
        const result = await Swal.fire({
            title: 'Mark as spam?',
            text: `Message from ${msg.name} will be marked as spam.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, mark as spam',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#ea580c',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.post(`/contact-messages/${msg.id}/mark-spam`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Contact Messages', href: '/contact-messages' }]}>
            <Head title="Contact Messages" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Contact Messages</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage inquiries and messages submitted via the contact form.
                        </p>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    {[
                        { label: 'Total', value: stats.total },
                        { label: 'Unread', value: stats.unread },
                        { label: 'New', value: stats.new },
                        { label: 'Replied', value: stats.replied },
                        { label: 'Spam', value: stats.spam },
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
                            placeholder="Search by name, email, subject, message…"
                            className="pl-9"
                        />
                    </form>

                    <select
                        value={filters.status}
                        onChange={(e) => applyFilters({ status: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="all">All statuses</option>
                        <option value="new">New</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                        <option value="spam">Spam</option>
                    </select>

                    <select
                        value={filters.sort}
                        onChange={(e) => applyFilters({ sort: e.target.value })}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                    >
                        <option value="latest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="unread">Unread only</option>
                    </select>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-lg border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium">Status</th>
                                    <th className="px-4 py-3 text-left font-medium">From</th>
                                    <th className="px-4 py-3 text-left font-medium">Subject</th>
                                    <th className="px-4 py-3 text-left font-medium">Date</th>
                                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {messages.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-16 text-center text-muted-foreground">
                                            No messages found.
                                        </td>
                                    </tr>
                                ) : (
                                    messages.data.map((m) => (
                                        <tr
                                            key={m.id}
                                            className={`transition-colors hover:bg-muted/40 ${
                                                !m.is_read ? 'bg-accent/30 font-medium' : ''
                                            }`}
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    {m.is_read ? (
                                                        <MailOpen className="h-4 w-4 text-muted-foreground" />
                                                    ) : (
                                                        <Mail className="h-4 w-4 text-primary" />
                                                    )}
                                                    <StatusBadge status={m.status} />
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{m.name}</span>
                                                    <span className="text-xs text-muted-foreground">{m.email}</span>
                                                </div>
                                            </td>
                                            <td className="max-w-[300px] px-4 py-3">
                                                <p className="truncate">{m.subject || '(no subject)'}</p>
                                                <p className="truncate text-xs text-muted-foreground">{m.message}</p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                {formatDate(m.created_at)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-1">
                                                    {/* View Detail */}
                                                    <Link href={`/contact-messages/${m.id}`}>
                                                        <Button variant="ghost" size="sm" title="View detail">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </Link>

                                                    {/* Reply */}
                                                    <Link href={`/contact-messages/${m.id}?reply=1`}>
                                                        <Button variant="ghost" size="sm" title="Reply">
                                                            <Reply className="h-4 w-4" />
                                                        </Button>
                                                    </Link>

                                                    {/* Spam */}
                                                    {m.status !== 'spam' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            title="Mark as spam"
                                                            className="text-orange-500 hover:text-orange-700"
                                                            onClick={() => markSpam(m)}
                                                        >
                                                            <AlertTriangle className="h-4 w-4" />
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
                {messages.last_page > 1 && (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                            Showing <span className="font-medium text-foreground">{messages.from ?? 0}</span> to{' '}
                            <span className="font-medium text-foreground">{messages.to ?? 0}</span> of{' '}
                            <span className="font-medium text-foreground">{messages.total}</span> results
                        </p>

                        <div className="flex flex-wrap justify-center gap-1">
                            {messages.links.map((link, i) => {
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

/* ---------- helpers ---------- */

function formatDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function StatusBadge({ status }: { status: MessageStatus }) {
    const map: Record<MessageStatus, string> = {
        new: 'bg-blue-100 text-blue-800',
        read: 'bg-gray-100 text-gray-700',
        replied: 'bg-green-100 text-green-800',
        closed: 'bg-yellow-100 text-yellow-800',
        spam: 'bg-red-100 text-red-800',
    };
    return (
        <span
            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                map[status] ?? 'bg-muted'
            }`}
        >
            {status}
        </span>
    );
}