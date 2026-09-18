import SiteLayout from '@/layouts/site-layout';
import { Link } from '@inertiajs/react';
import { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  children: ReactNode;
  /** Optional: shown under the form (e.g. "Already have an account?" links) */
  footer?: ReactNode;
}

/* Compact trust signals — 3 short one-liners */
const HIGHLIGHTS = [
  '500+ verified providers',
  'Escrow-secured payments',
  '24/7 Call Center — 4141',
];

export default function AuthShell({ title, description, children, footer }: Props) {
  return (
    <SiteLayout title={title}>
      {/* Designed background wrapper */}
      <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden bg-tolo-bg">
        {/* Background decoration — soft brand pattern */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(60% 50% at 10% 10%, color-mix(in oklab, var(--tolo-green) 10%, transparent) 0%, transparent 60%), radial-gradient(50% 40% at 90% 90%, color-mix(in oklab, var(--tolo-yellow) 12%, transparent) 0%, transparent 60%)',
          }}
        />
        {/* Subtle grid overlay */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(var(--tolo-text) 1px, transparent 1px), linear-gradient(90deg, var(--tolo-text) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Content grid */}
        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-14 items-center min-h-[calc(100vh-12rem)]">
            {/* ─── LEFT: compact brand panel ─── */}
            <aside className="hidden lg:flex flex-col justify-center">
              <Link href="/" className="inline-block w-fit">
                <span className="text-3xl xl:text-4xl font-extrabold tracking-tight">
                  <span className="text-tolo-green">TOLO</span>{' '}
                  <span className="text-tolo-yellow">Finds</span>
                </span>
              </Link>

              {/* Primary tagline — brand phrase */}
              <p className="mt-4 text-base font-semibold text-tolo-text">
                Find Trusted. <span className="text-tolo-green">Book Easily.</span>{' '}
                <span className="text-tolo-yellow">Get It Done.</span>
              </p>

              <h2 className="mt-8 text-3xl xl:text-4xl font-extrabold text-tolo-text leading-tight">
                Trusted local help,{' '}
                <span className="text-tolo-green">one search away.</span>
              </h2>

              <ul className="mt-8 space-y-3">
                {HIGHLIGHTS.map((h) => (
                  <li key={h} className="flex items-center gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-tolo-green shrink-0" />
                    <span className="text-sm text-tolo-text-muted">{h}</span>
                  </li>
                ))}
              </ul>
            </aside>

            {/* ─── RIGHT: form card ─── */}
            <main className="w-full flex justify-center lg:justify-end">
              <div className="w-full max-w-md">
                {/* Mobile-only compact brand */}
                <div className="lg:hidden mb-6 text-center">
                  <Link href="/" className="inline-block">
                    <span className="text-2xl font-extrabold tracking-tight">
                      <span className="text-tolo-green">TOLO</span>{' '}
                      <span className="text-tolo-yellow">Finds</span>
                    </span>
                  </Link>
                  <p className="mt-2 text-xs text-tolo-text-muted">
                    Find Trusted. Book Easily. Get It Done.
                  </p>
                </div>

                <div className="bg-tolo-surface/95 backdrop-blur-sm border border-tolo-border rounded-2xl shadow-xl p-6 sm:p-8">
                  <header className="mb-6">
                    <h1 className="text-2xl font-extrabold text-tolo-text">{title}</h1>
                    {description && (
                      <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">
                        {description}
                      </p>
                    )}
                  </header>

                  {children}
                </div>

                {footer && (
                  <div className="mt-6 text-center text-sm text-tolo-text-muted">
                    {footer}
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}