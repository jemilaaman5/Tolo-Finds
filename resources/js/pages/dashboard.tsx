import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { type ReactNode } from 'react';
import {
    LayoutGrid,
    TrendingUp,
    AlertCircle,
    CheckCircle2,
    Clock,
    ArrowRight,
} from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: dashboard().url },
];

interface Stat {
    label: string;
    value: string;
    hint?: string;
    tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

interface QuickLink {
    label: string;
    href: string;
}

interface RecentActivityItem {
    id: number;
    code?: string;
    title?: string;
    name?: string;
    subject?: string;
    service?: string;
    status?: string;
    priority?: string;
    date?: string;
}

interface Panel {
    title: string;
    items: RecentActivityItem[];
}

interface Props {
    role: 'provider' | 'client' | 'admin' | 'user';
    onboardingRequired?: boolean;
    stats?: Stat[];
    recentActivity?: RecentActivityItem[];
    panels?: Record<string, Panel>;
    quickLinks?: QuickLink[];
}

const ROLE_TITLES: Record<Props['role'], { title: string; subtitle: string }> = {
    provider: {
        title: 'Provider Dashboard',
        subtitle: 'Manage your service, availability, and profile.',
    },
    client: {
        title: 'Client Dashboard',
        subtitle: 'Track your service requests and company profile.',
    },
    admin: {
        title: 'Admin Dashboard',
        subtitle: 'Monitor platform activity and manage key operations.',
    },
    user: {
        title: 'Welcome',
        subtitle: 'Explore what TOLO Finds has to offer.',
    },
};

export default function Dashboard({
    role,
    onboardingRequired = false,
    stats = [],
    recentActivity = [],
    panels = {},
    quickLinks = [],
}: Props) {
    const meta = ROLE_TITLES[role] ?? ROLE_TITLES.user;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={meta.title} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-extrabold text-tolo-text">
                        {meta.title}
                    </h1>
                    <p className="mt-1 text-sm text-tolo-text-muted">
                        {meta.subtitle}
                    </p>
                </div>

                {/* Onboarding gate */}
                {onboardingRequired && (
                    <div className="flex flex-col gap-4 rounded-2xl border border-tolo-green/30 bg-tolo-green-light p-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-tolo-green" />
                            <div>
                                <h3 className="font-bold text-tolo-text">
                                    Complete your onboarding
                                </h3>
                                <p className="mt-1 text-sm text-tolo-text-muted">
                                    {role === 'provider'
                                        ? 'Submit your provider application to start receiving bookings.'
                                        : role === 'client'
                                        ? 'Complete your corporate onboarding to start submitting requests.'
                                        : 'Finish setting up your account.'}
                                </p>
                            </div>
                        </div>
                        <Link
                            href={role === 'provider' ? '/new-applications' : '/client-onboarding'}
                            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-tolo-green px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-tolo-green-dark"
                        >
                            {role === 'provider' ? 'Start application' : 'Continue setup'}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                )}

                {/* Stats grid */}
                {stats.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {stats.map((s) => (
                            <StatCard key={s.label} stat={s} />
                        ))}
                    </div>
                )}

                {/* Role-specific panels (admin views) */}
                {Object.keys(panels).length > 0 && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {Object.entries(panels).map(([key, panel]) => (
                            <PanelCard key={key} panel={panel} />
                        ))}
                    </div>
                )}

                {/* Recent activity */}
                {recentActivity.length > 0 && (
                    <div className="rounded-2xl border border-tolo-border bg-tolo-surface">
                        <div className="border-b border-tolo-border px-6 py-4">
                            <h2 className="font-bold text-tolo-text">Recent Activity</h2>
                        </div>
                        <ul className="divide-y divide-tolo-border">
                            {recentActivity.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-center justify-between gap-4 px-6 py-3"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            {item.code && (
                                                <span className="font-mono text-xs text-tolo-text-muted">
                                                    {item.code}
                                                </span>
                                            )}
                                            <span className="truncate text-sm font-medium text-tolo-text">
                                                {item.title}
                                            </span>
                                        </div>
                                        {item.priority && (
                                            <span className="mt-1 inline-block text-xs text-tolo-text-muted">
                                                Priority: {item.priority}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-3">
                                        {item.status && <StatusBadge status={item.status} />}
                                        {item.date && (
                                            <span className="text-xs text-tolo-text-muted">
                                                {item.date}
                                            </span>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

              

                {/* Empty fallback */}
                {!onboardingRequired &&
                    stats.length === 0 &&
                    recentActivity.length === 0 &&
                    Object.keys(panels).length === 0 && (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-tolo-border py-20">
                            <LayoutGrid className="h-10 w-10 text-tolo-text-muted" />
                            <p className="mt-3 text-sm text-tolo-text-muted">
                                Nothing to show yet.
                            </p>
                        </div>
                    )}
            </div>
        </AppLayout>
    );
}

/* ─── Sub-components ─── */

function StatCard({ stat }: { stat: Stat }) {
    const tones: Record<string, { bg: string; text: string; icon: ReactNode }> = {
        default: {
            bg: 'bg-tolo-bg-soft',
            text: 'text-tolo-text',
            icon: <LayoutGrid className="h-4 w-4 text-tolo-text-muted" />,
        },
        success: {
            bg: 'bg-green-50 dark:bg-green-950/40',
            text: 'text-green-700 dark:text-green-400',
            icon: <CheckCircle2 className="h-4 w-4" />,
        },
        warning: {
            bg: 'bg-yellow-50 dark:bg-yellow-950/40',
            text: 'text-yellow-700 dark:text-yellow-400',
            icon: <Clock className="h-4 w-4" />,
        },
        danger: {
            bg: 'bg-red-50 dark:bg-red-950/40',
            text: 'text-red-700 dark:text-red-400',
            icon: <AlertCircle className="h-4 w-4" />,
        },
        info: {
            bg: 'bg-blue-50 dark:bg-blue-950/40',
            text: 'text-blue-700 dark:text-blue-400',
            icon: <TrendingUp className="h-4 w-4" />,
        },
    };

    const tone = tones[stat.tone ?? 'default'] ?? tones.default;

    return (
        <div className="rounded-2xl border border-tolo-border bg-tolo-surface p-5">
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-tolo-text-muted">
                    {stat.label}
                </span>
                <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone.bg} ${tone.text}`}
                >
                    {tone.icon}
                </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold text-tolo-text">
                {stat.value}
            </div>
            {stat.hint && (
                <div className="mt-1 text-xs text-tolo-text-muted">{stat.hint}</div>
            )}
        </div>
    );
}

function PanelCard({ panel }: { panel: Panel }) {
    return (
        <div className="rounded-2xl border border-tolo-border bg-tolo-surface">
            <div className="border-b border-tolo-border px-6 py-4">
                <h2 className="font-bold text-tolo-text">{panel.title}</h2>
            </div>
            {panel.items.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-tolo-text-muted">
                    Nothing to show here yet.
                </div>
            ) : (
                <ul className="divide-y divide-tolo-border">
                    {panel.items.map((item) => (
                        <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-6 py-3"
                        >
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-tolo-text">
                                    {item.name ?? item.title ?? item.subject ?? '—'}
                                </div>
                                {item.service && (
                                    <div className="text-xs text-tolo-text-muted">
                                        {item.service}
                                    </div>
                                )}
                            </div>
                            <div className="shrink-0 text-right">
                                {item.status && <StatusBadge status={item.status} />}
                                {item.date && (
                                    <div className="text-xs text-tolo-text-muted">
                                        {item.date}
                                    </div>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        approved: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400',
        pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400',
        submitted: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400',
        in_review: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400',
        rejected: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400',
        completed: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400',
        cancelled: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        new: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400',
        read: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        replied: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400',
        archived: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        published: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400',
        draft: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    };

    const cls =
        colors[status] ??
        'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';

    return (
        <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${cls}`}
        >
            {status.replace(/_/g, ' ')}
        </span>
    );
}