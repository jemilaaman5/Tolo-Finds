import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { SERVICE_CATEGORIES } from '@/data/categories';
import { Link } from '@inertiajs/react';

export default function ServicesIndex() {
  return (
    <SiteLayout title="All Services">
      <PageHero
        eyebrow="Services"
        title="All 12 Service Categories"
        description="Professional help for every corner of your home, office, and daily life."
      />
      <Section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICE_CATEGORIES.map(cat => (
            <Link
              key={cat.slug}
              href={`/services/${cat.slug}`}
              className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green hover:shadow-md transition"
            >
              <div className="text-3xl mb-3">{cat.icon}</div>
              <h3 className="font-bold text-tolo-text">{cat.name}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted">{cat.description}</p>
            </Link>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}