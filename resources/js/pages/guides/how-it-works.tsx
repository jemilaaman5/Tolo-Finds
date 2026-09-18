import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';

const STEPS = [
  {
    n: '1',
    title: 'Search & Compare',
    desc: 'Enter your requirement and browse through profiles of verified local experts.',
  },
  {
    n: '2',
    title: 'Book with Confidence',
    desc: 'Review ratings, clear pricing, and book your service instantly.',
  },
  {
    n: '3',
    title: 'Get It Done',
    desc: 'Sit back while professional service providers handle the job safely and efficiently.',
  },
];

export default function HowItWorks() {
  return (
    <SiteLayout title="How It Works">
      <PageHero
        eyebrow="Guides"
        title="How TOLO Finds Works"
        description="Getting trusted help in three simple steps."
      />
      <Section>
        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map(s => (
            <div
              key={s.n}
              className="bg-tolo-surface border border-tolo-border rounded-2xl p-8"
            >
              <div className="w-12 h-12 rounded-full bg-tolo-green text-white font-extrabold flex items-center justify-center mb-4">
                {s.n}
              </div>
              <h3 className="font-bold text-lg text-tolo-text">{s.title}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}