import SiteLayout from '@/layouts/site-layout';
import Section from '@/components/section';
import ServiceCard from '@/components/service-card';
import { Link } from '@inertiajs/react';
import type { Service, ServiceCategory } from '@/types';

interface Props {
    category: ServiceCategory;
    services: Service[];
}

export default function ServiceShow({ category, services }: Props) {
    return (
        <SiteLayout title={category.name}>
            {/* ─── Category Hero with Background Image ─── */}
            <section className="relative overflow-hidden">
                {category.image ? (
                    <div
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                        style={{ backgroundImage: `url('${category.image}')` }}
                        aria-hidden="true"
                    />
                ) : (
                    <div
                        className="absolute inset-0 bg-gradient-to-br from-tolo-green-light to-tolo-surface"
                        aria-hidden="true"
                    />
                )}

                {/* Gradient overlay for readability */}
                <div
                    className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-tolo-bg"
                    aria-hidden="true"
                />

                {/* Content */}
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
                    <nav className="flex items-center gap-2 text-sm text-white/80 mb-5 flex-wrap">
                        <Link href="/" className="hover:text-white transition-colors">
                            Home
                        </Link>
                        <span>/</span>
                        <Link href="/services" className="hover:text-white transition-colors">
                            Services
                        </Link>
                        <span>/</span>
                        <span className="text-white">{category.name}</span>
                    </nav>

                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-semibold text-white mb-5">
                        Service Category
                    </span>

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight max-w-4xl">
                        {category.name}
                    </h1>

                    <p className="mt-5 text-lg text-white/90 max-w-2xl leading-relaxed">
                        {category.description}
                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            href="/services"
                            className="inline-block bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg"
                        >
                            Browse All Services
                        </Link>

                        <a
                            href="https://play.google.com/store/apps/details?id=com.tolofinds.app"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block border-2 border-white/70 text-white hover:bg-white hover:text-tolo-green font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Get Our Android App
                        </a>
                    </div>
                </div>
            </section>

            {/* ─── Services Grid ─── */}
            <Section>
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
                            Available Services
                        </h2>
                        <p className="mt-1 text-sm text-tolo-text-muted">
                            {services.length} {services.length === 1 ? 'service' : 'services'} in {category.name}
                        </p>
                    </div>
                </div>

                {services.length === 0 ? (
                    <div className="text-center py-16 bg-tolo-bg-soft border border-tolo-border rounded-2xl">
                        <div className="text-5xl mb-4">🔍</div>
                        <h3 className="font-bold text-lg text-tolo-text">No services yet</h3>
                        <p className="mt-2 text-sm text-tolo-text-muted">
                            We're adding providers for this category. Check back soon.
                        </p>
                        <Link
                            href="/services"
                            className="inline-block mt-6 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Browse Other Categories
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {services.map((service) => (
                            <ServiceCard
                                key={service.id}
                                service={service}
                                categorySlug={category.slug}
                            />
                        ))}
                    </div>
                )}
            </Section>
        </SiteLayout>
    );
}