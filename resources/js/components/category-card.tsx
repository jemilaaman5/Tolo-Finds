import { Link } from '@inertiajs/react';
import { 
    Wrench, Zap, Sparkles, Paintbrush, Hammer, Truck, 
    Laptop, Scissors, HeartPulse, GraduationCap, Car, 
    Home, Briefcase, Leaf, ShieldCheck, Utensils 
} from 'lucide-react';

interface CategoryCardProps {
    category: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        image: string | null;
    };
    serviceCount?: number;
}

// Helper to match a category to an icon and color theme
function getCategoryStyle(name: string, slug: string) {
    const text = `${name} ${slug}`.toLowerCase();

    if (text.match(/plumb|pipe|water/)) return { icon: Wrench, color: 'text-blue-500', bg: 'bg-blue-50' };
    if (text.match(/electric|power|wire/)) return { icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50' };
    if (text.match(/clean|maid|house/)) return { icon: Sparkles, color: 'text-teal-500', bg: 'bg-teal-50' };
    if (text.match(/paint|decor/)) return { icon: Paintbrush, color: 'text-pink-500', bg: 'bg-pink-50' };
    if (text.match(/carpent|wood|furnit/)) return { icon: Hammer, color: 'text-orange-500', bg: 'bg-orange-50' };
    if (text.match(/transp|mover|delivery|logist/)) return { icon: Truck, color: 'text-indigo-500', bg: 'bg-indigo-50' };
    if (text.match(/tech|it|computer|software/)) return { icon: Laptop, color: 'text-purple-500', bg: 'bg-purple-50' };
    if (text.match(/beauty|hair|salon|barber/)) return { icon: Scissors, color: 'text-rose-500', bg: 'bg-rose-50' };
    if (text.match(/health|medical|doctor|care/)) return { icon: HeartPulse, color: 'text-red-500', bg: 'bg-red-50' };
    if (text.match(/tutor|educat|school/)) return { icon: GraduationCap, color: 'text-cyan-500', bg: 'bg-cyan-50' };
    if (text.match(/auto|car|mechanic/)) return { icon: Car, color: 'text-slate-500', bg: 'bg-slate-50' };
    if (text.match(/food|cater|chef/)) return { icon: Utensils, color: 'text-yellow-500', bg: 'bg-yellow-50' };
    if (text.match(/garden|landscap/)) return { icon: Leaf, color: 'text-emerald-500', bg: 'bg-emerald-50' };
    if (text.match(/security|guard/)) return { icon: ShieldCheck, color: 'text-gray-600', bg: 'bg-gray-50' };
    if (text.match(/business|consult|finance/)) return { icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-50' };

    // Default fallback
    return { icon: Home, color: 'text-tolo-green', bg: 'bg-tolo-green-light' };
}

export default function CategoryCard({ category, serviceCount }: CategoryCardProps) {
    // Get the dynamic icon and colors based on the category name/slug
    const { icon: Icon, color, bg } = getCategoryStyle(category.name, category.slug);

    return (
        <Link
            href={`/services/${category.slug}`}
            className="group flex flex-col bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:shadow-xl hover:border-tolo-green/30 hover:-translate-y-1 transition-all duration-300"
        >
            {/* Header Area with dynamic image or icon */}
            <div className="relative h-40 overflow-hidden">
                {category.image ? (
                    <>
                        <div
                            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                            style={{ backgroundImage: `url('${category.image}')` }}
                            aria-hidden="true"
                        />
                        {/* Subtle overlay to make sure text/buttons pop if placed here later */}
                        <div className="absolute inset-0 bg-black/10 transition-opacity duration-300 group-hover:opacity-0" />
                    </>
                ) : (
                    <div className={`h-full w-full ${bg} flex items-center justify-center transition-transform duration-500 group-hover:scale-105`}>
                        <Icon 
                            size={56} 
                            strokeWidth={1.5} 
                            className={`${color} opacity-80 group-hover:opacity-100 transition-opacity`} 
                        />
                    </div>
                )}
            </div>

            {/* Content Area */}
            <div className="p-5 flex flex-col flex-1">
                <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors">
                    {category.name}
                </h3>

                {category.description && (
                    <p className="mt-2 text-sm text-tolo-text-muted line-clamp-2 flex-1">
                        {category.description}
                    </p>
                )}

                {/* Footer Area */}
                <div className="mt-4 pt-4 border-t border-tolo-border/50 flex items-center justify-between">
                    {typeof serviceCount === 'number' ? (
                        <div className="text-xs font-semibold text-tolo-green bg-tolo-green-light px-2.5 py-1 rounded-full">
                            {serviceCount} {serviceCount === 1 ? 'service' : 'services'}
                        </div>
                    ) : (
                        <span />
                    )}
                    
                    <span className="text-sm font-medium text-tolo-text-muted group-hover:text-tolo-green transition-colors flex items-center gap-1">
                        Explore &rarr;
                    </span>
                </div>
            </div>
        </Link>
    );
}