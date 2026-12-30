import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import CategoryCard from '@/components/category-card';
import AdvertisementBanner from '@/components/advertisement-banner';
import { Link } from '@inertiajs/react';
import type { AdvertisementData } from '@/types';

// Shape of a single service category as received from the backend.
interface CategoryItem {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
    service_count: number;
}

// Props injected into the ServicesIndex page.
interface Props {
    categories: CategoryItem[];
    topAd?: AdvertisementData | null;
    search?: string;
}

/**
 * ServicesIndex
 * Lists service categories in a responsive grid.
 * When `search` is set, only matching categories are shown and the
 * hero title reflects the active query.
 */
export default function ServicesIndex({ categories, topAd, search = '' }: Props) {
    const hasSearch = search.trim() !== '';

    return (
        <SiteLayout title={hasSearch ? `Search: ${search}` : 'All Services'}>
            {/* Page hero — title adapts to the active search */}
            <PageHero
                eyebrow="Services"
                title={
                    hasSearch
                        ? `Results for "${search}"`
                        : `All ${categories.length} Service Categories`
                }
                description={
                    hasSearch
                        ? `${categories.length} matching ${
                              categories.length === 1 ? 'category' : 'categories'
                          } found.`
                        : 'Professional help for every corner of your home, office, and daily life.'
                }
            />

            {/* Optional top advertisement banner */}
            {topAd && (
                <section className="bg-tolo-bg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                        <AdvertisementBanner ad={topAd} />
                    </div>
                </section>
            )}

            <Section>
                {/* Empty state — different copy for search vs no data */}
                {categories.length === 0 ? (
                    <div className="text-center py-16 bg-tolo-bg-soft border border-tolo-border rounded-2xl">
                        <div className="text-5xl mb-4">🔍</div>
                        <h3 className="font-bold text-lg text-tolo-text">
                            {hasSearch ? `No results for "${search}"` : 'No services available yet'}
                        </h3>
                        <p className="mt-2 text-sm text-tolo-text-muted">
                            {hasSearch
                                ? 'Try a different keyword, or browse all categories.'
                                : 'Providers are joining soon. Check back later.'}
                        </p>
                        {hasSearch && (
                            <Link
                                href="/services"
                                className="inline-block mt-6 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                            >
                                Clear search
                            </Link>
                        )}
                    </div>
                ) : (
                    // Responsive grid of category cards
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {categories.map((cat) => (
                            <CategoryCard
                                key={cat.slug}
                                category={cat}
                                serviceCount={cat.service_count}
                            />
                        ))}
                    </div>
                )}
            </Section>
        </SiteLayout>
    );
}