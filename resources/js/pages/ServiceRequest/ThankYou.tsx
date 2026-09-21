import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
    reference: string | null;
}

export default function ServiceRequestThankYou({ reference }: Props) {
    return (
        <AppLayout breadcrumbs={[{ title: 'Request received', href: '#' }]}>
            <Head title="Request received" />

            <div className="mx-auto max-w-xl p-4 text-center md:p-10">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
                    <CheckCircle2 className="h-10 w-10 text-green-600" />
                </div>

                <h1 className="mt-6 text-2xl font-semibold">Request received!</h1>
                <p className="mt-2 text-muted-foreground">
                    Thank you. Our corporate team will review your request and assign a
                    verified provider. You'll receive an email at the contact address you
                    provided.
                </p>

                {reference && (
                    <div className="mt-6 rounded-lg border border-border bg-muted/40 p-4">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">
                            Reference number
                        </p>
                        <p className="mt-1 font-mono text-lg font-semibold">
                            {reference}
                        </p>
                    </div>
                )}

                <div className="mt-8 flex justify-center gap-3">
                    <Link href="/">
                        <Button variant="outline">Back to home</Button>
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}