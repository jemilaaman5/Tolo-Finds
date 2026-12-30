import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import AdvertisementForm from './Form';

interface Ad {
    id: number;
    title: string;
    category: string | null;
    description: string | null;
    cover_url: string | null;
    video_url: string | null;
    booking_url: string | null;
    cta_text: string | null;
    placement: string;
    boost_tier: string;
    sort_order: number;
    target_audience: string;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    status: string;
}

interface Props {
    advertisement: Ad;
    placements: string[];
    audiences: string[];
    boostTiers: string[];
}

export default function AdvertisementEdit({ advertisement, placements, audiences, boostTiers }: Props) {
    return (
        <AppLayout>
            <Head title={`Edit: ${advertisement.title}`} />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">Edit Advertisement</h1>
                    <p className="text-sm text-muted-foreground">
                        Status: <span className="font-medium">{advertisement.status}</span>
                    </p>
                </div>
                <AdvertisementForm
                    initial={{
                        title: advertisement.title,
                        category: advertisement.category ?? '',
                        description: advertisement.description ?? '',
                        video_url: advertisement.video_url ?? '',
                        link_url: advertisement.booking_url ?? '',
                        cta_text: advertisement.cta_text ?? '',
                        placement: advertisement.placement,
                        boost_tier: advertisement.boost_tier,
                        sort_order: advertisement.sort_order,
                        target_audience: advertisement.target_audience,
                        starts_at: advertisement.starts_at ?? '',
                        ends_at: advertisement.ends_at ?? '',
                        is_active: advertisement.is_active,
                    }}
                    placements={placements}
                    audiences={audiences}
                    boostTiers={boostTiers}
                    submitLabel="Save changes"
                    action={`/advertisement/${advertisement.id}`}
                    method="put"
                    existingImageUrl={advertisement.cover_url}
                />
            </div>
        </AppLayout>
    );
}