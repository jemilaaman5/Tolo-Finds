import { Link } from '@inertiajs/react';
import type { ServiceCategory } from '@/types';

interface Props {
    category: ServiceCategory;
    variant?: 'default' | 'compact';
}

export default function CategoryCard({ category, variant = 'default' }: Props) {
    const aspect = variant === 'compact' ? 'aspect-[16/9]' : 'aspect-[16/10]';

    return (
        <Link
            href={`/services/${category.slug}`}
            className="group block bg-tolo-bg-soft border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg hover:-translate-y-1 transition-all"
        >
            <div className={`${aspect} overflow-hidden bg-tolo-surface`}>
                {category.image ? (
                    <img
                        src={category.image}
                        alt={category.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                        <span className="text-4xl font-extrabold text-tolo-green">
                            {category.name.charAt(0)}
                        </span>
                    </div>
                )}
            </div>

            <div className="p-6">
                <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors">
                    {category.name}
                </h3>
                <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2">
                    {category.description}
                </p>
                <span className="inline-block mt-4 text-sm font-semibold text-tolo-green">
                    Browse →
                </span>
            </div>
        </Link>
    );
}