import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import CategoryCard from '@/components/category-card';
import AdvertisementBanner from '@/components/advertisement-banner';
import type { ServiceCategory } from '@/types';

interface AdvertisementData {
    id: number;
    title: string;
    description: string;
    image: string | null;
    video_url?: string | null;
    link_url: string | null;
    cta_text: string | null;
}

interface Props {
    categories: ServiceCategory[];
    topAd?: AdvertisementData | null;
}

export default function ServicesIndex({ categories, topAd }: Props) {
    return (
        <SiteLayout title="All Services">
            <PageHero
                eyebrow="Services"
                title={`All ${categories.length} Service Categories`}
                description="Professional help for every corner of your home, office, and daily life."
            />

            {topAd && (
                <section className="bg-tolo-bg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                        <AdvertisementBanner ad={topAd} />
                    </div>
                </section>
            )}

            <Section>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categories.map((cat) => (
                        <CategoryCard key={cat.slug} category={cat} />
                    ))}
                </div>
            </Section>
        </SiteLayout>
    );
}