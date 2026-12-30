import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import {
    CheckCircle2, Clock, XCircle, ArrowRight, FileText,
} from 'lucide-react';

/* ══════════════════════════════════════════════════════════════
   TYPES — matches transformProfile() on the backend
   ══════════════════════════════════════════════════════════════ */

interface DocumentItem {
    id: number;
    type: string;
    original_name: string;
    status: 'pending' | 'approved' | 'rejected';
    size: number;
    size_human: string;
}

interface Profile {
    id: number;
    slug: string;
    username: string;
    kyc_status: 'pending' | 'under_review' | 'approved' | 'rejected' | string;
    kyc_rejection_reason: string | null;
    verified_at: string | null;
    is_verified_badge: boolean;

    bio: string | null;
    years_experience: number | null;
    service_location: string | null;
    company_type: string;
    company_name: string | null;
    service_item_ids: string[];
    service_pricing: Array<{ service_item_id: string; price_etb: number | null }>;

    service_radius_km: number;
    working_days: string[];
    working_hours_start: string;
    working_hours_end: string;

    documents: DocumentItem[];
}

interface Props {
    profile: Profile | null;
}

/* ══════════════════════════════════════════════════════════════
   STATUS CONFIG — static classes (Tailwind can detect them)
   ══════════════════════════════════════════════════════════════ */

const STATUS_CONFIG: Record<
    string,
    {
        icon: typeof Clock;
        border: string;
        bg: string;
        iconColor: string;
        titleColor: string;
        bodyColor: string;
        title: string;
        message: string;
    }
> = {
    under_review: {
        icon: Clock,
        border: 'border-blue-200 dark:border-blue-900',
        bg: 'bg-blue-50 dark:bg-blue-950/40',
        iconColor: 'text-blue-600 dark:text-blue-400',
        titleColor: 'text-blue-900 dark:text-blue-100',
        bodyColor: 'text-blue-700 dark:text-blue-300',
        title: 'Application under review',
        message: "We're reviewing your application. This usually takes 24–48 hours.",
    },
    approved: {
        icon: CheckCircle2,
        border: 'border-green-200 dark:border-green-900',
        bg: 'bg-green-50 dark:bg-green-950/40',
        iconColor: 'text-green-600 dark:text-green-400',
        titleColor: 'text-green-900 dark:text-green-100',
        bodyColor: 'text-green-700 dark:text-green-300',
        title: 'Application approved',
        message: 'You can now start receiving bookings on TOLO Finds.',
    },
    rejected: {
        icon: XCircle,
        border: 'border-red-200 dark:border-red-900',
        bg: 'bg-red-50 dark:bg-red-950/40',
        iconColor: 'text-red-600 dark:text-red-400',
        titleColor: 'text-red-900 dark:text-red-100',
        bodyColor: 'text-red-700 dark:text-red-300',
        title: 'Application rejected',
        message: 'Please review the reason below and resubmit your application.',
    },
    pending: {
        icon: Clock,
        border: 'border-gray-200 dark:border-gray-800',
        bg: 'bg-gray-50 dark:bg-gray-900/40',
        iconColor: 'text-gray-600 dark:text-gray-400',
        titleColor: 'text-gray-900 dark:text-gray-100',
        bodyColor: 'text-gray-700 dark:text-gray-300',
        title: 'Application in progress',
        message: 'You have an unfinished application. Continue where you left off.',
    },
};

const FALLBACK = {
    icon: FileText,
    border: 'border-gray-200 dark:border-gray-800',
    bg: 'bg-gray-50 dark:bg-gray-900/40',
    iconColor: 'text-gray-600 dark:text-gray-400',
    titleColor: 'text-gray-900 dark:text-gray-100',
    bodyColor: 'text-gray-700 dark:text-gray-300',
    title: 'No application yet',
    message: 'You have not started your provider application yet.',
};

/* ══════════════════════════════════════════════════════════════
   MAIN
   ══════════════════════════════════════════════════════════════ */

export default function Status({ profile }: Props) {
    const status = profile?.kyc_status ?? 'none';
    const config = STATUS_CONFIG[status] ?? FALLBACK;
    const Icon = config.icon;

    const showResumeButton =
        !profile || status === 'pending' || status === 'rejected';

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Application Status', href: '/new-applications/status' },
            ]}
        >
            <Head title="Application Status" />

            <div className="mx-auto max-w-2xl p-6">
                <div className={`rounded-2xl border-2 ${config.border} ${config.bg} p-8 text-center`}>
                    <Icon className={`mx-auto h-16 w-16 ${config.iconColor}`} />
                    <h1 className={`mt-4 text-2xl font-bold ${config.titleColor}`}>
                        {config.title}
                    </h1>
                    <p className={`mt-2 ${config.bodyColor}`}>{config.message}</p>

                    {/* Rejection reason */}
                    {status === 'rejected' && profile?.kyc_rejection_reason && (
                        <div className="mt-6 rounded-lg border border-red-200 bg-white p-4 text-left dark:border-red-900 dark:bg-red-950/60">
                            <p className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                Reviewer's note
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm text-red-900 dark:text-red-100">
                                {profile.kyc_rejection_reason}
                            </p>
                        </div>
                    )}

                    {/* Approval date */}
                    {status === 'approved' && profile?.verified_at && (
                        <p className={`mt-4 text-xs ${config.bodyColor}`}>
                            Approved on{' '}
                            {new Date(profile.verified_at).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </p>
                    )}

                    {/* Documents summary */}
                    {profile && profile.documents.length > 0 && (
                        <div className="mt-6 rounded-lg border border-border bg-white/60 p-4 text-left dark:bg-black/20">
                            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Documents submitted ({profile.documents.length})
                            </p>
                            <ul className="mt-2 space-y-1.5 text-sm">
                                {profile.documents.map((d) => (
                                    <li
                                        key={d.id}
                                        className="flex items-center justify-between gap-3 text-foreground"
                                    >
                                        <span className="truncate">
                                            {prettyDocType(d.type)}
                                        </span>
                                        <span
                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                                d.status === 'approved'
                                                    ? 'bg-green-100 text-green-700'
                                                    : d.status === 'rejected'
                                                      ? 'bg-red-100 text-red-700'
                                                      : 'bg-yellow-100 text-yellow-700'
                                            }`}
                                        >
                                            {d.status}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Resume / view buttons */}
                <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                    {showResumeButton && (
                        <Link
                            href="/new-applications"
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                        >
                            {profile ? 'Continue application' : 'Start application'}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    )}

                    {status === 'approved' && (
                        <Link
                            href="/provider/dashboard"
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                        >
                            Go to dashboard
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

/* ══════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════ */

function prettyDocType(type: string): string {
    return type
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}