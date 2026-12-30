import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import ProviderServiceForm from './partials/ServiceForm';

interface Props {
    categories: { id: number; name: string }[];
}

export default function ProviderServiceCreate({ categories }: Props) {
    return (
        <AppLayout>
            <Head title="Add Service" />
            <div className="mx-auto max-w-3xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">Add Service</h1>
                    <p className="text-sm text-muted-foreground">Describe a service you provide to customers.</p>
                </div>
                <ProviderServiceForm categories={categories} submitLabel="Create service" action="/provider-services" method="post" />
            </div>
        </AppLayout>
    );
}