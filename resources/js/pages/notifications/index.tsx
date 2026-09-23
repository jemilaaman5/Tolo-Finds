import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    Info,
    AlertTriangle,
    XCircle,
    Trash2,
    CheckCheck,
} from 'lucide-react';
import Swal from 'sweetalert2';

type NotificationType = 'info' | 'success' | 'warning' | 'error';

interface Notification {
    id: number;
    title: string;
    message: string;
    type: NotificationType;
    href: string | null;
    scope: 'user' | 'role' | 'all';
    created_at: string;
    read: boolean;
    sender: { id: number; name: string; avatar?: string } | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    notifications: Paginated<Notification>;
    filter: 'all' | 'unread' | 'read';
    unreadCount: number;
}

const iconByType: Record<NotificationType, typeof Info> = {
    info: Info,
    success: Check,
    warning: AlertTriangle,
    error: XCircle,
};

const iconColorByType: Record<NotificationType, string> = {
    info: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40',
    success: 'text-green-600 bg-green-50 dark:bg-green-950/40',
    warning: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/40',
    error: 'text-red-600 bg-red-50 dark:bg-red-950/40',
};

export default function NotificationsIndex({ notifications, filter, unreadCount }: Props) {
    const setFilter = (f: string) => {
        router.get('/notifications', { filter: f }, { preserveScroll: true, replace: true });
    };

    const markAll = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const markRead = (id: number) => {
        router.post(`/notifications/${id}/read`, {}, { preserveScroll: true });
    };

    const remove = async (id: number) => {
        const result = await Swal.fire({
            title: 'Delete this notification?',
            text: "You won't be able to revert this.",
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

        router.delete(`/notifications/${id}`, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: 'Deleted!',
                    text: 'The notification has been removed.',
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end',
                });
            },
            onError: () => {
                Swal.fire({
                    title: 'Error',
                    text: 'Could not delete the notification. Please try again.',
                    icon: 'error',
                    confirmButtonColor: '#dc2626',
                });
            },
        });
    };

    const emptyMessage =
        filter === 'unread'
            ? "You're all caught up! No unread notifications."
            : filter === 'read'
              ? 'No read notifications yet.'
              : 'No notifications to show.';

    const subtitle =
        unreadCount > 0
            ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
            : filter === 'read'
              ? 'No read notifications yet.'
              : 'All caught up!';

    return (
        <AppLayout breadcrumbs={[{ title: 'Notifications', href: '/notifications' }]}>
            <Head title="Notifications" />

            <div className="w-full space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Notifications</h1>
                        <p className="text-sm text-muted-foreground">{subtitle}</p>
                    </div>

                    {unreadCount > 0 && (
                        <Button variant="outline" size="sm" onClick={markAll}>
                            <CheckCheck className="mr-2 h-4 w-4" />
                            Mark all as read
                        </Button>
                    )}
                </div>

                <div className="flex gap-1 border-b">
                    {(['all', 'unread', 'read'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={cn(
                                '-mb-px border-b-2 px-4 py-2 text-sm font-medium capitalize transition-colors',
                                filter === f
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {f}
                            {f === 'unread' && unreadCount > 0 && (
                                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {notifications.data.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-16 text-center">
                        <p className="text-muted-foreground">{emptyMessage}</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {notifications.data.map((n) => {
                            const TypeIcon = iconByType[n.type] ?? Info;

                            return (
                                <div
                                    key={n.id}
                                    className={cn(
                                        'group relative flex gap-4 rounded-lg border p-4 transition-colors',
                                        !n.read && 'border-primary/30 bg-accent/30',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                                            iconColorByType[n.type] ?? iconColorByType.info,
                                        )}
                                    >
                                        <TypeIcon className="h-5 w-5" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-semibold">{n.title}</h3>
                                                {!n.read && (
                                                    <span className="h-2 w-2 rounded-full bg-primary" />
                                                )}
                                            </div>
                                            <span className="shrink-0 text-xs text-muted-foreground">
                                                {n.created_at}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {n.message}
                                        </p>

                                        <div className="mt-2 flex items-center gap-3 text-xs">
                                            {n.href && (
                                                <Link
                                                    href={n.href}
                                                    onClick={() => !n.read && markRead(n.id)}
                                                    className="font-medium text-primary hover:underline"
                                                >
                                                    View →
                                                </Link>
                                            )}
                                            {!n.read && (
                                                <button
                                                    onClick={() => markRead(n.id)}
                                                    className="text-muted-foreground hover:text-foreground"
                                                >
                                                    Mark as read
                                                </button>
                                            )}
                                            <button
                                                onClick={() => remove(n.id)}
                                                className="ml-auto flex items-center gap-1 text-muted-foreground hover:text-red-600"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {notifications.last_page > 1 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {notifications.links.map((link, i) => {
                            if (!link.url) {
                                return (
                                    <span
                                        key={i}
                                        className="rounded-md border px-3 py-1.5 text-sm pointer-events-none opacity-50"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                );
                            }

                            return (
                                <Link
                                    key={i}
                                    href={link.url}
                                    preserveScroll
                                    className={cn(
                                        'rounded-md border px-3 py-1.5 text-sm',
                                        link.active
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'hover:bg-accent',
                                    )}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            );
                        })}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}