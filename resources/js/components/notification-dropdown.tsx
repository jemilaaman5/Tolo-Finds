import { Icon } from '@/components/icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    Check,
    Info,
    AlertTriangle,
    XCircle,
    CheckCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type NotificationType = 'info' | 'success' | 'warning' | 'error';

interface Notification {
    id: number;
    title: string;
    message: string;
    type: NotificationType;
    href?: string | null;
    created_at: string;
    read: boolean;
}

const iconByType: Record<NotificationType, typeof Info> = {
    info: Info,
    success: Check,
    warning: AlertTriangle,
    error: XCircle,
};

const iconColorByType: Record<NotificationType, string> = {
    info: 'text-blue-500',
    success: 'text-green-600',
    warning: 'text-yellow-500',
    error: 'text-red-500',
};

interface PageProps {
    notifications?: Notification[] | null;
    unreadNotificationsCount?: number;
    [key: string]: unknown;
}

export function NotificationDropdown() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    const page = usePage<PageProps>().props;

    // ✅ Safely normalize to an array of valid notification objects
    const rawNotifications = Array.isArray(page.notifications)
        ? page.notifications
        : page.notifications && typeof page.notifications === 'object'
          ? Object.values(page.notifications)
          : [];

    // ✅ Filter out null/undefined/invalid entries
    const notifications: Notification[] = rawNotifications.filter(
        (n): n is Notification =>
            n !== null &&
            n !== undefined &&
            typeof n === 'object' &&
            typeof (n as Notification).id !== 'undefined' &&
            typeof (n as Notification).title === 'string',
    );

    const unreadCount =
        typeof page.unreadNotificationsCount === 'number'
            ? page.unreadNotificationsCount
            : 0;

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, []);

    const markAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const markRead = (id: number) => {
        router.post(`/notifications/${id}/read`, {}, { preserveScroll: true });
    };

    return (
        <div className="relative" ref={ref}>
            <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen((o) => !o)}
                aria-label="Notifications"
                className="group relative h-9 w-9 cursor-pointer"
            >
                <Bell className="!size-5 opacity-80 group-hover:opacity-100" />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </Button>

            {open && (
                <div className="absolute right-0 z-50 mt-2 w-80 origin-top-right rounded-lg border bg-popover text-popover-foreground shadow-lg sm:w-96">
                    <div className="flex items-center justify-between border-b px-4 py-3">
                        <h3 className="text-sm font-semibold">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllRead}
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <Icon iconNode={CheckCheck} className="h-3.5 w-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                                No notifications yet
                            </div>
                        ) : (
                            notifications.map((n) => {
                                // ✅ Defensive: fall back to 'info' if type is invalid
                                const type: NotificationType =
                                    n.type && iconByType[n.type] ? n.type : 'info';
                                const TypeIcon = iconByType[type];

                                const body = (
                                    <div
                                        onClick={() => !n.read && markRead(n.id)}
                                        className={cn(
                                            'flex cursor-pointer gap-3 border-b px-4 py-3 last:border-b-0 transition-colors hover:bg-accent/50',
                                            !n.read && 'bg-accent/30',
                                        )}
                                    >
                                        <div className="mt-0.5 shrink-0">
                                            <TypeIcon
                                                className={cn(
                                                    'h-4 w-4',
                                                    iconColorByType[type] ??
                                                        iconColorByType.info,
                                                )}
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-medium leading-tight">
                                                    {n.title}
                                                </p>
                                                {!n.read && (
                                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-tolo-green" />
                                                )}
                                            </div>
                                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                {n.message}
                                            </p>
                                            <p className="mt-1 text-[11px] text-muted-foreground">
                                                {n.created_at}
                                            </p>
                                        </div>
                                    </div>
                                );

                                return n.href ? (
                                    <Link
                                        key={n.id}
                                        href={n.href}
                                        onClick={() => setOpen(false)}
                                    >
                                        {body}
                                    </Link>
                                ) : (
                                    <div key={n.id}>{body}</div>
                                );
                            })
                        )}
                    </div>

                    <div className="border-t px-4 py-2 text-center">
                        <Link
                            href="/notifications"
                            onClick={() => setOpen(false)}
                            className="text-xs font-medium hover:underline"
                        >
                            View all notifications
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}