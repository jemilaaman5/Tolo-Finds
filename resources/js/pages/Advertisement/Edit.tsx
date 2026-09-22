import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import AdvertisementForm from './Form';

interface Ad {
    id: number;
    title: string;
    slug: string;
    description: string;
    image: string | null;
    image_url: string | null;
    video_url: string | null;
    link_url: string | null;
    cta_text: string | null;
    placement: string;
    target_audience: string;
    starts_at: string | null;
    ends_at: string | null;
    sort_order: number;
    is_active: boolean;
}

interface Props {
    advertisement: Ad;
    placements: string[];
    audiences: string[];
}

export default function AdvertisementEdit({ advertisement, placements, audiences }: Props) {
    return (
        <AppLayout>
            <Head title={`Edit: ${advertisement.title}`} />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <h1 className="mb-6 text-2xl font-bold">Edit Advertisement</h1>
                <AdvertisementForm
                    initial={{
                        title: advertisement.title,
                        slug: advertisement.slug,
                        description: advertisement.description,
                        image: advertisement.image ?? '',
                        video_url: advertisement.video_url ?? '',
                        link_url: advertisement.link_url ?? '',
                        cta_text: advertisement.cta_text ?? '',
                        placement: advertisement.placement,
                        target_audience: advertisement.target_audience,
                        starts_at: advertisement.starts_at ?? '',
                        ends_at: advertisement.ends_at ?? '',
                        sort_order: advertisement.sort_order,
                        is_active: advertisement.is_active,
                    }}
                    placements={placements}
                    audiences={audiences}
                    submitLabel="Save changes"
                    action={`/advertisement/${advertisement.id}`}
                    method="put"
                    existingImageUrl={advertisement.image_url}
                />
            </div>
        </AppLayout>
    );
}