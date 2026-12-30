import { usePage } from '@inertiajs/react';
import type { SharedData, ServiceCategory } from '@/types';

interface SharedProps extends Partial<SharedData> {
    serviceCategories?: ServiceCategory[];
}

export function useServiceCategories(): { categories: ServiceCategory[] } {
    const { serviceCategories = [] } = usePage<SharedProps>().props;

    return {
        categories: serviceCategories as ServiceCategory[],
    };
}