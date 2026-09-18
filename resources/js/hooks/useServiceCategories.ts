import { usePage } from '@inertiajs/react';
import type { SharedData, ServiceCategory } from '@/types';

/**
 * Slugs flagged as "featured" on the homepage.
 * Move to DB (is_featured column) later if you want admin control.
 */
const FEATURED_SLUGS = [
    'home-family-care',
    'repair-maintenance',
    'cleaning-services',
    'movers-packers',
];

export function useServiceCategories() {
    const { serviceCategories = [] } = usePage<SharedData>().props;

    const categories: ServiceCategory[] = serviceCategories.map((c) => ({
        ...c,
        featured: FEATURED_SLUGS.includes(c.slug),
    }));

    return {
        categories,
        featured: categories.filter((c) => c.featured),
        bySlug: (slug: string) => categories.find((c) => c.slug === slug),
    };
}