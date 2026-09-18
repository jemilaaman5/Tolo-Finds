import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import CategoryCard from '@/components/category-card';
import { useServiceCategories } from '@/hooks/useServiceCategories';

export default function ServicesIndex() {
  const { categories } = useServiceCategories();

  return (
    <SiteLayout title="All Services">
      <PageHero
        eyebrow="Services"
        title={`All ${categories.length} Service Categories`}
        description="Professional help for every corner of your home, office, and daily life."
      />
      <Section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map(cat => (
            <CategoryCard key={cat.slug} category={cat} />
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}