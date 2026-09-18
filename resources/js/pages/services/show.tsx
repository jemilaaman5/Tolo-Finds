import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { SERVICE_CATEGORIES } from '@/data/categories';

export default function ServiceShow({ category }: { category: string }) {
  const cat = SERVICE_CATEGORIES.find(c => c.slug === category);

  return (
    <SiteLayout title={cat?.name ?? 'Service'}>
      <PageHero
        eyebrow="Service"
        title={cat?.name ?? 'Service'}
        description={cat?.description}
      />
      <Section>
        <p className="text-tolo-text-muted">
          Provider listings for <strong className="text-tolo-text">{cat?.name}</strong> will appear here.
        </p>
      </Section>
    </SiteLayout>
  );
}