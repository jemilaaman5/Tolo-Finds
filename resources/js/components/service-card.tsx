import { Link } from '@inertiajs/react';
import { useState } from 'react';
import type { Service } from '@/types';

interface Props {
  service: Service;
  categorySlug: string;
}

const PRICE_LABEL: Record<Service['price_type'], string> = {
  fixed:   '',
  hourly:  '/hr',
  monthly: '/mo',
  quote:   '',
};

export default function ServiceCard({ service, categorySlug }: Props) {
  const [imgFailed, setImgFailed] = useState(false);

  // 👇 Build the full URL from the raw DB path
  const imageUrl = service.featured_image
    ? service.featured_image.startsWith('http')
      ? service.featured_image
      : `/storage/${service.featured_image}`
    : null;

  const showImage = !!imageUrl && !imgFailed;

  const priceDisplay =
    service.price_type === 'quote'
      ? 'Request a quote'
      : service.price !== null
      ? `ETB ${service.price.toLocaleString()}${PRICE_LABEL[service.price_type]}`
      : 'Contact for price';

  return (
    <Link
      href={`/services/${categorySlug}/${service.slug}`}
      className="group bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg transition-all flex flex-col"
    >
      <div className="aspect-[16/10] overflow-hidden bg-tolo-surface relative">
        {showImage ? (
          <img
            src={imageUrl!}
            alt={service.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
            <span className="text-4xl font-extrabold text-tolo-green">
              {service.title.charAt(0)}
            </span>
          </div>
        )}

        {service.is_featured && (
          <span className="absolute top-3 left-3 bg-tolo-yellow text-white text-xs font-bold px-3 py-1 rounded-full shadow">
            Featured
          </span>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors">
          {service.title}
        </h3>
        <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2 flex-1">
          {service.description}
        </p>

        <div className="mt-4 pt-4 border-t border-tolo-border flex items-center justify-between">
          <span className="text-sm font-bold text-tolo-green">{priceDisplay}</span>
        </div>
      </div>
    </Link>
  );
}