import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import ServiceForm from './partials/ServiceForm';

interface AdminService {
    id: number;
    title: string;
    slug: string;
    description: string;
    featured_image_url: string | null;
    service_category_id: number | null;
    price: number | null;
    price_type: string | null;
    features: string[];
    technologies: string[];
    is_featured: boolean;
    sort_order: number;
    status: boolean;
}

interface Props {
    service: AdminService;
    categories: { id: number; name: string }[];
}

export default function ServiceEdit({ service, categories }: Props) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Service Management', href: '/service-management' },
                { title: 'Edit', href: `/service-management/${service.id}/edit` },
            ]}
        >
            <Head title={`Edit: ${service.title}`} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Edit Service</h1>
                    <p className="text-sm text-muted-foreground">
                        Update the details below and click Save changes.
                    </p>
                </div>

                <ServiceForm
                    key={`edit-service-${service.id}`}
                    categories={categories}
                    initial={{
                        title: service.title ?? '',
                        slug: service.slug ?? '',
                        description: service.description ?? '',
                        service_category_id: service.service_category_id ?? '',
                        price:
                            service.price !== null && service.price !== undefined
                                ? service.price
                                : '',
                        price_type: service.price_type ?? 'fixed',
                        features: Array.isArray(service.features) ? service.features : [],
                        technologies: Array.isArray(service.technologies)
                            ? service.technologies
                            : [],
                        is_featured: Boolean(service.is_featured),
                        sort_order: service.sort_order ?? 0,
                        status: Boolean(service.status),
                    }}
                    featuredImageUrl={service.featured_image_url}
                    submitLabel="Save changes"
                    action={`/service-management/${service.id}`}
                    method="put"
                />
            </div>
        </AppLayout>
    );
}