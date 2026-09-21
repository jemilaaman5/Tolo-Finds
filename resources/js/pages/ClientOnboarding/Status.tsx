import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Head, Link } from '@inertiajs/react';
import {
    CheckCircle2, Clock, XCircle, AlertTriangle, Building2, Pencil, Send,
} from 'lucide-react';

interface SelfClient {
    id: number;
    company_name: string;
    tin_number: string | null;
    status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'suspended';
    rejection_reason: string | null;
    submitted_at: string | null;
    approved_at: string | null;
}

interface Props {
    client: SelfClient | null;
}

export default function ClientOnboardingStatus({ client }: Props) {
    if (!client) {
        return (
            <AppLayout breadcrumbs={[{ title: 'Corporate Status', href: '/client/onboarding/status' }]}>
                <Head title="Corporate Status" />
                <div className="mx-auto max-w-2xl p-6 text-center md:p-10">
                    <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h1 className="mt-4 text-2xl font-semibold">No corporate profile yet</h1>
                    <p className="mt-2 text-muted-foreground">
                        Register your company to start requesting services from TOLO.
                    </p>
                    <Link href="/client/onboarding/register" className="mt-6 inline-block">
                        <Button>Register your company</Button>
                    </Link>
                </div>
            </AppLayout>
        );
    }

    const isRejected = client.status === 'rejected';
    const isApproved = client.status === 'approved';
    const canEdit = client.status === 'pending' || isRejected;

    return (
        <AppLayout breadcrumbs={[{ title: 'Corporate Status', href: '/client/onboarding/status' }]}>
            <Head title="Corporate Status" />

            <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold">{client.company_name}</h1>
                        <p className="text-sm text-muted-foreground">
                            {client.tin_number ? `TIN: ${client.tin_number}` : 'Corporate account'}
                        </p>
                    </div>
                </div>

                {isApproved && (
                    <div className="rounded-2xl border border-green-300 bg-green-50 p-5 dark:border-green-900 dark:bg-green-950/40">
                        <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-green-600" />
                            <div>
                                <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                                    Your corporate account is approved
                                </p>
                                <p className="mt-1 text-sm text-green-700/80 dark:text-green-400/80">
                                    You can now submit service requests to TOLO.
                                </p>
                                <div className="mt-3 flex gap-2">
                                    <Link href="/service-request/new">
                                        <Button>
                                            <Send className="mr-2 h-4 w-4" />
                                            Submit a request
                                        </Button>
                                    </Link>
                                    <Link href="/service-request">
                                        <Button variant="outline">My requests</Button>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {client.status === 'pending' && (
                    <div className="rounded-2xl border border-yellow-300 bg-yellow-50 p-5 dark:border-yellow-900 dark:bg-yellow-950/40">
                        <div className="flex items-start gap-3">
                            <Clock className="mt-0.5 h-6 w-6 shrink-0 text-yellow-600" />
                            <div>
                                <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-300">
                                    Pending review
                                </p>
                                <p className="mt-1 text-sm text-yellow-700/80 dark:text-yellow-400/80">
                                    Our team will review your submission within 24–48 hours.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {client.status === 'under_review' && (
                    <div className="rounded-2xl border border-blue-300 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/40">
                        <div className="flex items-start gap-3">
                            <Clock className="mt-0.5 h-6 w-6 shrink-0 text-blue-600" />
                            <div>
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                                    Under review
                                </p>
                                <p className="mt-1 text-sm text-blue-700/80 dark:text-blue-400/80">
                                    A reviewer is looking at your profile right now.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {isRejected && (
                    <div className="rounded-2xl border border-red-300 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/40">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                                    Your registration was rejected
                                </p>
                                <p className="mt-1 text-sm text-red-700/80 dark:text-red-400/80">
                                    Please review the reason, correct the info, and resubmit.
                                </p>
                                {client.rejection_reason && (
                                    <div className="mt-3 rounded-lg border border-red-200 bg-white p-4 dark:border-red-900 dark:bg-red-950/60">
                                        <p className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                            Reviewer's note
                                        </p>
                                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-red-900 dark:text-red-100">
                                            {client.rejection_reason}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {client.status === 'suspended' && (
                    <div className="rounded-2xl border border-gray-300 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900/40">
                        <div className="flex items-start gap-3">
                            <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-gray-600" />
                            <div>
                                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Account suspended
                                </p>
                                <p className="mt-1 text-sm text-gray-700/80 dark:text-gray-400/80">
                                    Contact support for more information.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {canEdit && (
                    <div className="flex gap-3">
                        <Link href="/client/onboarding/edit">
                            <Button variant="outline">
                                <Pencil className="mr-2 h-4 w-4" />
                                {isRejected ? 'Fix & resubmit' : 'Edit details'}
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}