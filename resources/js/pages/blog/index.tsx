import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';

export default function BlogIndex() {
  return (
    <SiteLayout title="Blog">
      <PageHero
        eyebrow="Blog"
        title="Insights & Updates"
        description="Industry insights, tips for hiring local help, and company updates."
      />
      <Section>
        <p className="text-tolo-text-muted">Posts coming soon.</p>
      </Section>
    </SiteLayout>
  );
}