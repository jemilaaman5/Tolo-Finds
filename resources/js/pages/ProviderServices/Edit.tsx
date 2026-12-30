import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import ProviderServiceForm from './partials/ServiceForm';

interface Service {
    id: number;
    name: string;
    emoji: string | null;
    description: string | null;
    category_id: number | null;
    price_etb: number | null;
    is_active: boolean;
    custom_service_id: string;
}

interface Props {
    service: Service;
    categories: { id: number; name: string }[];
}

export default function ProviderServiceEdit({ service, categories }: Props) {
    return (
        <AppLayout>
            <Head title={`Edit: ${service.name}`} />
            <div className="mx-auto max-w-3xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">Edit Service</h1>
                    <p className="text-sm text-muted-foreground">
                        ID: <span className="font-mono">{service.custom_service_id}</span>
                    </p>
                </div>
                <ProviderServiceForm
                    initial={{
                        name: service.name,
                        emoji: service.emoji ?? '',
                        description: service.description ?? '',
                        category_id: service.category_id ?? '',
                        price_etb: service.price_etb ?? '',
                        is_active: service.is_active,
                    }}
                    categories={categories}
                    submitLabel="Save changes"
                    action={`/provider-services/${service.id}`}
                    method="put"
                />
            </div>
        </AppLayout>
    );
}