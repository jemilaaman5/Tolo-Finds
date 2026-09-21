import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Building2, Mail, Phone } from 'lucide-react';

interface ClientRequest {
    id: number;
    reference_no: string;
    company_name: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    service: { id: number; title: string } | null;
    service_title: string | null;
    description: string;
    site_address: string | null;
    city: string | null;
    sub_city: string | null;
    preferred_date: string | null;
    preferred_time: string | null;
    urgency: string;
    status: string;
    provider: { id: number; name: string | null } | null;
    assigned_at: string | null;
    completed_at: string | null;
    admin_notes: string | null;
    created_at: string;
}

interface Props {
    request: ClientRequest;
}

export default function ServiceRequestShowClient({ request }: Props) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'My Service Requests', href: '/service-request' },
                { title: request.reference_no, href: '#' },
            ]}
        >
            <Head title={`Request ${request.reference_no}`} />

            <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
                <div className="flex items-center gap-3">
                    <Link href="/service-request">
                        <Button variant="ghost" size="sm">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-semibold">{request.reference_no}</h1>
                        <p className="text-sm text-muted-foreground">
                            Submitted {new Date(request.created_at).toLocaleString()}
                        </p>
                    </div>
                </div>

                <div className="rounded-lg border p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Status
                    </p>
                    <p className="mt-1 text-lg font-semibold capitalize">
                        {request.status.replace('_', ' ')}
                    </p>
                    {request.provider && (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Assigned to <b>{request.provider.name}</b>
                        </p>
                    )}
                </div>

                <div className="rounded-lg border p-5">
                    <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                        Your request
                    </h2>
                    <p className="whitespace-pre-wrap text-sm">{request.description}</p>
                </div>

                <div className="rounded-lg border p-5 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Building2 className="h-4 w-4" />
                        {request.company_name} — {request.contact_name}
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4" /> {request.contact_email}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4" /> {request.contact_phone}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}