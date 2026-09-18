import { ReactNode } from 'react';

interface Props {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}

export default function PageHero({ eyebrow, title, description, children }: Props) {
  return (
    <section className="bg-tolo-green-light border-b border-tolo-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        {eyebrow && (
          <div className="text-xs font-bold uppercase tracking-wider text-tolo-green mb-3">
            {eyebrow}
          </div>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-tolo-text">
          {title}
        </h1>
        {description && (
          <p className="mt-4 text-lg text-tolo-text-muted max-w-2xl">{description}</p>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}