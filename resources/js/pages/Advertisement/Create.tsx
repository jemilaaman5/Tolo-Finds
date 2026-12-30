import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import AdvertisementForm from './Form';

interface Props {
    placements: string[];
    audiences: string[];
    boostTiers: string[];
}

export default function AdvertisementCreate({ placements, audiences, boostTiers }: Props) {
    return (
        <AppLayout>
            <Head title="New Advertisement" />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">New Advertisement</h1>
                    <p className="text-sm text-muted-foreground">Create a new banner or campaign.</p>
                </div>
                <AdvertisementForm
                    placements={placements}
                    audiences={audiences}
                    boostTiers={boostTiers}
                    submitLabel="Create advertisement"
                    action="/advertisement"
                    method="post"
                />
            </div>
        </AppLayout>
    );
}