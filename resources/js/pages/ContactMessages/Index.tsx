import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Search,
    Mail,
    MailOpen,
    Trash2,
    Eye,
    Circle,
    Archive,
    Reply,
    AlertTriangle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

type MessageStatus = 'new' | 'read' | 'replied' | 'archived' | 'spam';
type MessagePriority = 'low' | 'normal' | 'high' | 'urgent';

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
    priority: MessagePriority;
    assigned_user: { id: number; name: string } | null;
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
        priority: string;
        sort: string;
    };
    stats: { total: number; unread: number; new: number; replied: number };
}

interface PageProps {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

export default function ContactMessagesIndex({
    messages,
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
        router.get(
            '/contact-messages',
            { ...filters, ...patch },
            { preserveScroll: true, replace: true },
        );
    };

    const destroy = async (msg: MessageRow) => {
        const result = await Swal.fire({
            title: 'Delete this message?',
            text: `From ${msg.name} — this cannot be undone.`,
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

        router.delete(`/contact-messages/${msg.id}`, {
            preserveScroll: true,
            onSuccess: () =>
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted!',
                    text: 'The message has been removed.',
                    confirmButtonColor: '#16a34a',
                    timer: 1800,
                    timerProgressBar: true,
                }),
        });
    };

    const quickAction = (
        msg: MessageRow,
        action: 'mark-read' | 'mark-replied' | 'mark-unread' | 'archive',
    ) => {
        router.post(
            `/contact-messages/${msg.id}/${action}`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[{ title: 'Contact Messages', href: '/contact-messages' }]}
        >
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
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        { label: 'Total', value: stats.total },
                        { label: 'Unread', value: stats.unread },
                        { label: 'New', value: stats.new },
                        { label: 'Replied', value: stats.replied },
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
                        <option value="archived">Archived</option>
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

                {/* List */}
                <div className="overflow-hidden rounded-lg border divide-y">
                    {messages.data.length === 0 ? (
                        <div className="p-16 text-center text-muted-foreground">
                            No messages found.
                        </div>
                    ) : (
                        messages.data.map((m) => (
                            <div
                                key={m.id}
                                className={`flex items-start gap-4 p-4 transition-colors hover:bg-muted/40 ${
                                    !m.is_read ? 'bg-accent/30' : ''
                                }`}
                            >
                                {/* Icon */}
                                <div className="mt-0.5 shrink-0">
                                    {m.is_read ? (
                                        <MailOpen className="h-5 w-5 text-muted-foreground" />
                                    ) : (
                                        <Mail className="h-5 w-5 text-primary" />
                                    )}
                                </div>

                                {/* Body */}
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="truncate font-semibold">
                                            {m.name}
                                        </p>
                                        {!m.is_read && (
                                            <Circle className="h-2 w-2 fill-primary text-primary" />
                                        )}
                                        <span className="text-xs text-muted-foreground">
                                            &lt;{m.email}&gt;
                                        </span>
                                        <StatusBadge status={m.status} />
                                        <PriorityBadge priority={m.priority} />
                                    </div>

                                    <p className="mt-1 truncate text-sm font-medium">
                                        {m.subject || '(no subject)'}
                                    </p>
                                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                                        {m.message}
                                    </p>

                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                        <span>{formatDate(m.created_at)}</span>
                                        {m.company && <span>• {m.company}</span>}
                                        {m.phone && <span>• {m.phone}</span>}
                                        {m.assigned_user && (
                                            <span>• Assigned to {m.assigned_user.name}</span>
                                        )}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                                    <Link href={`/contact-messages/${m.id}`}>
                                        <Button variant="ghost" size="sm" title="View">
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </Link>

                                    {!m.is_read ? (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Mark as read"
                                            onClick={() => quickAction(m, 'mark-read')}
                                        >
                                            <MailOpen className="h-4 w-4" />
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Mark as unread"
                                            onClick={() => quickAction(m, 'mark-unread')}
                                        >
                                            <Mail className="h-4 w-4" />
                                        </Button>
                                    )}

                                    {m.status !== 'replied' && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Mark as replied"
                                            onClick={() => quickAction(m, 'mark-replied')}
                                        >
                                            <Reply className="h-4 w-4" />
                                        </Button>
                                    )}

                                    {m.status !== 'archived' && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Archive"
                                            onClick={() => quickAction(m, 'archive')}
                                        >
                                            <Archive className="h-4 w-4" />
                                        </Button>
                                    )}

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Delete"
                                        className="text-red-500 hover:text-red-700"
                                        onClick={() => destroy(m)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination */}
                {messages.last_page > 1 && (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                            Showing{' '}
                            <span className="font-medium text-foreground">
                                {messages.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-medium text-foreground">
                                {messages.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
                                {messages.total}
                            </span>{' '}
                            results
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
        archived: 'bg-yellow-100 text-yellow-800',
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

function PriorityBadge({ priority }: { priority: MessagePriority }) {
    const map: Record<MessagePriority, string> = {
        low: 'bg-slate-100 text-slate-700',
        normal: 'bg-slate-100 text-slate-700',
        high: 'bg-orange-100 text-orange-800',
        urgent: 'bg-red-100 text-red-800',
    };
    if (priority === 'normal' || priority === 'low') {
        return null; // don't clutter normal/low
    }
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                map[priority]
            }`}
        >
            <AlertTriangle className="h-3 w-3" />
            {priority}
        </span>
    );
}