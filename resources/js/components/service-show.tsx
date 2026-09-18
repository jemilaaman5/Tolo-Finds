import SiteLayout from '@/layouts/site-layout';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import type { Service, ServiceCategory } from '@/types';

interface Props {
  category: ServiceCategory;
  service: Service;
}

const PRICE_LABEL: Record<Service['price_type'], string> = {
  fixed:   '',
  hourly:  '/hr',
  monthly: '/mo',
  quote:   '',
};

export default function ServiceShow({ category, service }: Props) {
  const priceDisplay =
    service.price_type === 'quote'
      ? 'Request a quote'
      : service.price !== null
      ? `ETB ${service.price.toLocaleString()}${PRICE_LABEL[service.price_type]}`
      : 'Contact for price';

  return (
    <SiteLayout title={service.title}>
      <section className="relative overflow-hidden">
        {service.featured_image ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${service.featured_image}')` }}
            aria-hidden="true"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-tolo-green-light to-tolo-surface" aria-hidden="true" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-tolo-bg" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <nav className="flex items-center gap-2 text-sm text-white/80 mb-5 flex-wrap">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/services" className="hover:text-white transition-colors">Services</Link>
            <span>/</span>
            <Link href={`/services/${category.slug}`} className="hover:text-white transition-colors">
              {category.name}
            </Link>
            <span>/</span>
            <span className="text-white">{service.title}</span>
          </nav>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-semibold text-white mb-5">
            Service
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight max-w-4xl">
            {service.title}
          </h1>

          <p className="mt-5 text-lg text-white/90 max-w-2xl leading-relaxed">
            {service.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <span className="text-2xl font-extrabold text-white">{priceDisplay}</span>
            <Link
              href="/contact"
              className="inline-block bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg"
            >
              Book Now
            </Link>
          </div>
        </div>
      </section>

      <Section>
        <div className="max-w-3xl">
          <h2 className="text-2xl font-extrabold text-tolo-text mb-4">About this service</h2>
          <p className="text-tolo-text-muted leading-relaxed">{service.description}</p>

          {service.features.length > 0 && (
            <>
              <h3 className="mt-10 text-lg font-bold text-tolo-text">What's included</h3>
              <ul className="mt-3 space-y-2">
                {service.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-tolo-text-muted">
                    <span className="text-tolo-green font-bold mt-0.5">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Section>
    </SiteLayout>
  );
}