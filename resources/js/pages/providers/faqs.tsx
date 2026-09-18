import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';

const FAQS = [
  { q: 'How do I get verified?', a: 'Submit your ID and any relevant certifications through the provider portal. Most verifications complete within 48 hours.' },
  { q: 'How do I get paid?', a: 'Payments are released to your wallet after the customer confirms the job is complete.' },
  { q: 'Is there a fee?', a: 'TOLO Finds takes a small commission per completed booking. No upfront costs.' },
];

export default function ProviderFAQs() {
  return (
    <SiteLayout title="Provider FAQs">
      <PageHero
        eyebrow="Providers"
        title="Provider FAQs"
        description="Answers to the most common provider questions."
      />
      <Section>
        <div className="space-y-4 max-w-3xl">
          {FAQS.map(f => (
            <div key={f.q} className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <h3 className="font-bold text-tolo-text">{f.q}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted">{f.a}</p>
            </div>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}