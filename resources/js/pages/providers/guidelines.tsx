import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';

export default function ProviderGuidelines() {
  return (
    <SiteLayout title="Provider Guidelines">
      <PageHero
        eyebrow="Providers"
        title="Provider Guidelines"
        description="Everything you need to succeed on TOLO Finds."
      />
      <Section>
        <p className="text-tolo-text-muted">Guidelines coming soon.</p>
      </Section>
    </SiteLayout>
  );
}