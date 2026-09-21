import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import ServiceForm from './partials/ServiceForm';

interface Props {
    categories: { id: number; name: string }[];
}

export default function ServiceCreate({ categories }: Props) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Service Management', href: '/service-management' },
                { title: 'Create', href: '/service-management/create' },
            ]}
        >
            <Head title="Create Service" />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Create Service</h1>
                    <p className="text-sm text-muted-foreground">
                        Fill in the details below and click Create service.
                    </p>
                </div>

                <ServiceForm
                    key="create-service"
                    categories={categories}
                    submitLabel="Create service"
                    action="/service-management"
                    method="post"
                />
            </div>
        </AppLayout>
    );
}