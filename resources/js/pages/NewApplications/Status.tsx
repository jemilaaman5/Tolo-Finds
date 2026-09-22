import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, Clock, XCircle, ArrowRight } from 'lucide-react';

interface Props {
    provider: {
        id: number;
        status: string;
        rejection_reason: string | null;
        submitted_at: string | null;
    };
}

export default function Status({ provider }: Props) {
    const config = {
        under_review: {
            icon: Clock,
            color: 'blue',
            title: 'Application under review',
            message: "We're reviewing your application. This usually takes 24–48 hours.",
        },
        approved: {
            icon: CheckCircle2,
            color: 'green',
            title: 'Application approved',
            message: 'You can now start receiving bookings on TOLO Finds.',
        },
        rejected: {
            icon: XCircle,
            color: 'red',
            title: 'Application rejected',
            message: 'Please review the reason below and resubmit your application.',
        },
        pending: {
            icon: Clock,
            color: 'gray',
            title: 'Application in progress',
            message: 'You have an unfinished application. Continue where you left off.',
        },
    }[provider.status] ?? {
        icon: Clock,
        color: 'gray',
        title: 'Application status',
        message: 'Your application is being processed.',
    };

    const Icon = config.icon;

    return (
        <AppLayout breadcrumbs={[{ title: 'Application Status', href: '/new-applications/status' }]}>
            <Head title="Application Status" />

            <div className="mx-auto max-w-2xl p-6">
                <div className={`rounded-2xl border-2 border-${config.color}-200 bg-${config.color}-50 p-8 text-center`}>
                    <Icon className={`mx-auto h-16 w-16 text-${config.color}-600`} />
                    <h1 className={`mt-4 text-2xl font-bold text-${config.color}-900`}>
                        {config.title}
                    </h1>
                    <p className={`mt-2 text-${config.color}-700`}>{config.message}</p>

                    {provider.status === 'rejected' && provider.rejection_reason && (
                        <div className="mt-6 rounded-lg border border-red-200 bg-white p-4 text-left">
                            <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                                Reviewer's note
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm text-red-900">
                                {provider.rejection_reason}
                            </p>
                        </div>
                    )}
                </div>

                {(provider.status === 'rejected' || provider.status === 'pending') && (
                    <div className="mt-6 text-center">
                        <Link
                            href="/new-applications"
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                        >
                            Continue application
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}