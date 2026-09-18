import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { ReactNode } from 'react';

interface Props {
  title: string;
  eyebrow?: string;
  description?: string;
  lastUpdated: string;
  children: ReactNode;
}

export default function LegalLayout({
  title,
  eyebrow = 'Legal',
  description,
  lastUpdated,
  children,
}: Props) {
  return (
    <SiteLayout title={title}>
      <PageHero eyebrow={eyebrow} title={title} description={description} />
      <Section>
        <div className="max-w-3xl">
          <p className="text-xs uppercase tracking-wider text-tolo-text-muted mb-8">
            Last updated: {lastUpdated}
          </p>
          <div className="space-y-6 text-tolo-text leading-relaxed">
            {children}
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}

export function LegalHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-xl font-extrabold text-tolo-text pt-4">{children}</h2>
  );
}

export function LegalText({ children }: { children: ReactNode }) {
  return <p className="text-sm text-tolo-text-muted leading-relaxed">{children}</p>;
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-2 text-sm text-tolo-text-muted">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}