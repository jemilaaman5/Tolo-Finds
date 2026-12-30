import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { type BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
];

interface Props {
    displayName: string;
}

export default function Dashboard({ displayName }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />

            <div className="flex h-full flex-1 items-center justify-center p-6">
                <div className="max-w-lg text-center">
                    <h1 className="text-3xl font-extrabold text-tolo-text">
                        Welcome, {displayName} 👋
                    </h1>
                    <p className="mt-3 text-sm text-tolo-text-muted">
                        You're signed in. Use the navigation above to get started.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}