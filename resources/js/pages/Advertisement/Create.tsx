import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import AdvertisementForm from './Form';

interface Props {
    placements: string[];
    audiences: string[];
}

export default function AdvertisementCreate({ placements, audiences }: Props) {
    return (
        <AppLayout>
            <Head title="New Advertisement" />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <h1 className="mb-6 text-2xl font-bold">New Advertisement</h1>
                <AdvertisementForm
                    placements={placements}
                    audiences={audiences}
                    submitLabel="Create"
                    action="/advertisement"
                    method="post"
                />
            </div>
        </AppLayout>
    );
}