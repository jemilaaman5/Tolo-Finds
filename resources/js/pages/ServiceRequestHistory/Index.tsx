import React from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { CheckCircle2, History } from 'lucide-react';

interface Props {
    message: string;
    time: string;
}

export default function ServiceRequestHistoryIndex({ message, time }: Props) {
    return (
        <AppLayout>
            <Head title="Service Request History" />
            <div className="p-6 max-w-2xl mx-auto">
                <div className="rounded-lg border-2 border-dashed border-green-400 bg-green-50 dark:bg-green-900/20 p-8 text-center">
                    <History size={48} className="mx-auto text-green-600 dark:text-green-400 mb-3" />
                    <h1 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-2">
                        Connected
                    </h1>
                    <p className="text-sm font-mono text-green-700 dark:text-green-300">
                        {message}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                        Server time: {time}
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}