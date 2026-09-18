import { ReactNode } from 'react';

interface Props {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  alt?: boolean;
}

export default function Section({ title, subtitle, children, alt = false }: Props) {
  return (
    <section className={`py-14 lg:py-20 ${alt ? 'bg-tolo-bg-soft' : 'bg-tolo-bg'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {(title || subtitle) && (
          <div className="max-w-2xl mb-10">
            {title && (
              <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">{title}</h2>
            )}
            {subtitle && <p className="mt-3 text-tolo-text-muted">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}