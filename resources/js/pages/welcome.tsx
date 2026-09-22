import SiteLayout from '@/layouts/site-layout';
import { Link } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';
import { useServiceCategories } from '@/hooks/useServiceCategories';
import CategoryCard from '@/components/category-card';
import type { Partner, BlogItem } from '@/types';

interface AdvertisementData {
    id: number;
    title: string;
    description: string;
    image: string | null;
    link_url: string | null;
    cta_text: string | null;
}

interface Props {
    partners: Partner[];
    latestBlogs: BlogItem[];
    topAd?: AdvertisementData | null;
}

export default function Welcome({ partners, latestBlogs, topAd }: Props) {
    return (
        <SiteLayout title="Find Trusted Local Services in Ethiopia">
            <Hero />
            {topAd && <AdvertisementBanner ad={topAd} />}
            <FeaturedCategories />
            <HowItWorks />
            <Partners partners={partners} />
            <LatestBlogs blogs={latestBlogs} />
            <CTASection />
        </SiteLayout>
    );
}

/* ---------------- ADVERTISEMENT BANNER ---------------- */
function AdvertisementBanner({ ad }: { ad: AdvertisementData }) {
    return (
        <section className="bg-tolo-bg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 lg:pt-16">
                <a
                    href={ad.link_url ? `/ad/${ad.id}/click` : '#'}
                    target={ad.link_url ? '_blank' : undefined}
                    rel={ad.link_url ? 'noopener noreferrer' : undefined}
                    className="group block overflow-hidden rounded-2xl border border-tolo-border bg-tolo-surface transition-all hover:border-tolo-green hover:shadow-lg"
                >
                    <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
                        {ad.image && (
                            <div className="aspect-[16/9] overflow-hidden bg-tolo-bg-soft md:aspect-auto md:h-full">
                                <img
                                    src={ad.image}
                                    alt={ad.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                            </div>
                        )}
                        <div className={`flex flex-col justify-center p-8 lg:p-10 ${!ad.image ? 'md:col-span-2' : ''}`}>
                            <span className="inline-block w-fit rounded-full bg-tolo-green-light border border-tolo-border px-3 py-1 text-xs font-semibold text-tolo-green mb-3">
                                Sponsored
                            </span>
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-tolo-text leading-tight">
                                {ad.title}
                            </h3>
                            {ad.description && (
                                <p className="mt-3 text-sm sm:text-base text-tolo-text-muted leading-relaxed line-clamp-3">
                                    {ad.description}
                                </p>
                            )}
                            {ad.cta_text && (
                                <span className="mt-6 inline-flex w-fit items-center gap-1 rounded-xl bg-tolo-green hover:bg-tolo-green-dark px-6 py-3 text-sm font-semibold text-white transition-colors">
                                    {ad.cta_text}
                                    <span aria-hidden>→</span>
                                </span>
                            )}
                        </div>
                    </div>
                </a>
            </div>
        </section>
    );
}

/* ---------------- HERO ---------------- */
function Hero() {
    const [query, setQuery] = useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const q = query.trim();
        if (!q) return;
        window.location.href = `/search?q=${encodeURIComponent(q)}`;
    };

    return (
        <section className="relative overflow-hidden bg-gradient-to-b from-tolo-green-light to-tolo-bg">
            <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: "url('/images/addis.jpg')" }}
                aria-hidden="true"
            />
            <div
                className="absolute inset-0 bg-gradient-to-b from-tolo-green-light/90 to-tolo-bg/95"
                aria-hidden="true"
            />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
                <div className="max-w-3xl">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tolo-surface border border-tolo-border text-xs font-semibold text-tolo-green mb-5">
                        Trusted across Ethiopia
                    </span>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-tolo-text leading-tight">
                        Find Trusted. <span className="text-tolo-green">Book Easily.</span>{' '}
                        <span className="text-tolo-yellow">Get It Done.</span>
                    </h1>
                    <p className="mt-6 text-lg text-tolo-text-muted max-w-2xl">
                        Discover verified local service providers in Addis Ababa and across Ethiopia — all in one place.
                    </p>

                    <form
                        onSubmit={handleSearch}
                        className="mt-8 flex flex-col sm:flex-row gap-3 bg-tolo-surface rounded-2xl p-2 border border-tolo-border shadow-sm max-w-2xl"
                    >
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="What service do you need? (e.g., Plumber, Cleaner)"
                            className="flex-1 px-4 py-3 rounded-xl outline-none text-tolo-text placeholder-tolo-text-muted bg-transparent"
                        />
                        <button
                            type="submit"
                            className="bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            Find a Service
                        </button>
                    </form>

                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                        <Link
                            href="/providers/register"
                            className="text-sm font-semibold text-tolo-text hover:text-tolo-green underline underline-offset-4"
                        >
                            Become a Provider →
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tolo-text-muted">
                            <span>500+ Verified Providers</span>
                            <span>4.8 Average Rating</span>
                            <span>Serving All of Ethiopia</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------------- FEATURED CATEGORIES ---------------- */
function FeaturedCategories() {
    const { featured, categories } = useServiceCategories();

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-12">
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        Explore Our Core Services
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">
                        Professional help for every corner of your home, office, and daily life.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {featured.map((cat) => (
                        <CategoryCard key={cat.slug} category={cat} />
                    ))}
                </div>

                <div className="text-center mt-10">
                    <Link
                        href="/services"
                        className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                    >
                        View All {categories.length} Categories
                    </Link>
                </div>
            </div>
        </section>
    );
}

/* ---------------- HOW IT WORKS ---------------- */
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

function HowItWorks() {
    return (
        <section className="py-16 lg:py-20 bg-tolo-green-light">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-14">
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        How TOLO Finds Works
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">Getting trusted help in three simple steps.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {STEPS.map((s) => (
                        <div key={s.n} className="bg-tolo-surface rounded-2xl p-8 border border-tolo-border shadow-sm">
                            <div className="w-14 h-14 rounded-full bg-tolo-green text-white text-xl font-extrabold flex items-center justify-center mb-5">
                                {s.n}
                            </div>
                            <h3 className="font-bold text-xl text-tolo-text">{s.title}</h3>
                            <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">{s.desc}</p>
                        </div>
                    ))}
                </div>

                <div className="text-center mt-12">
                    <Link
                        href="/guides/how-it-works"
                        className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                    >
                        Learn More
                    </Link>
                </div>
            </div>
        </section>
    );
}

/* ---------------- PARTNERS CAROUSEL ---------------- */
function Partners({ partners }: { partners: Partner[] }) {
    const scrollerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el || partners.length === 0) return;

        let frame: number;
        let offset = 0;
        const speed = 0.5;

        const tick = () => {
            offset += speed;
            if (offset >= el.scrollWidth / 2) {
                offset = 0;
            }
            el.scrollLeft = offset;
            frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [partners.length]);

    if (partners.length === 0) return null;

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
                <div className="text-center max-w-2xl mx-auto">
                    <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
                        Trusted Partners
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        Loved by Customers & Providers
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">
                        Real stories from partners and businesses building with TOLO Finds every day.
                    </p>
                </div>
            </div>

            <div
                ref={scrollerRef}
                className="overflow-x-hidden whitespace-nowrap select-none"
                style={{ scrollBehavior: 'auto' }}
            >
                <div className="inline-flex gap-6 px-6">
                    {[...partners, ...partners].map((p, i) => {
                        const inner = (
                            <div
                                className="shrink-0 w-64 h-40 flex items-center justify-center bg-tolo-surface border border-tolo-border rounded-2xl px-6 hover:border-tolo-green transition-colors"
                                title={p.name}
                            >
                                {p.logo_url ? (
                                    <img
                                        src={p.logo_url}
                                        alt={p.name}
                                        loading="lazy"
                                        className="max-h-28 max-w-full object-contain"
                                    />
                                ) : (
                                    <span className="text-base font-bold text-tolo-text text-center">
                                        {p.name}
                                    </span>
                                )}
                            </div>
                        );

                        return p.website_url ? (
                            <a
                                key={`${p.id}-${i}`}
                                href={p.website_url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {inner}
                            </a>
                        ) : (
                            <div key={`${p.id}-${i}`}>{inner}</div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

/* ---------------- LATEST BLOGS ---------------- */
function LatestBlogs({ blogs }: { blogs: BlogItem[] }) {
    if (blogs.length === 0) return null;

    return (
        <section className="py-16 lg:py-20 bg-tolo-green-light">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
                    <div>
                        <span className="inline-block px-3 py-1 rounded-full bg-tolo-surface border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
                            From the Blog
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                            Latest Insights
                        </h2>
                        <p className="mt-2 text-tolo-text-muted">
                            Tips, guides, and stories from the TOLO Finds community.
                        </p>
                    </div>
                    <Link
                        href="/blog"
                        className="text-sm font-semibold text-tolo-green hover:text-tolo-green-dark underline underline-offset-4"
                    >
                        View all articles →
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {blogs.map((post) => (
                        <article
                            key={post.id}
                            className="group bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col"
                        >
                            <Link href={`/blog/${post.slug}`} className="block">
                                <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft">
                                    {post.featured_image ? (
                                        <img
                                            src={post.featured_image}
                                            alt={post.title}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                            <span className="text-4xl font-extrabold text-tolo-green">
                                                {post.title.charAt(0)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </Link>

                            <div className="p-6 flex-1 flex flex-col">
                                <div className="flex items-center gap-3 text-xs text-tolo-text-muted mb-3 flex-wrap">
                                    {post.category && (
                                        <span className="px-2 py-0.5 rounded-full bg-tolo-green-light text-tolo-green font-semibold">
                                            {post.category}
                                        </span>
                                    )}
                                    {post.date && (
                                        <span>
                                            {new Date(post.date).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                            })}
                                        </span>
                                    )}
                                    <span>· {post.read_time} min read</span>
                                </div>

                                <Link href={`/blog/${post.slug}`}>
                                    <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors leading-snug">
                                        {post.title}
                                    </h3>
                                </Link>

                                <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2 flex-1">
                                    {post.excerpt}
                                </p>

                                <Link
                                    href={`/blog/${post.slug}`}
                                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tolo-green hover:text-tolo-green-dark transition-colors"
                                >
                                    Read more →
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ---------------- FINAL CTA ---------------- */
function CTASection() {
    return (
        <section className="py-16 lg:py-20 bg-tolo-green">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                    Ready to get things done?
                </h2>
                <p className="mt-4 text-white/85">
                    Join thousands of customers and providers building trust across Ethiopia.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        href="/services"
                        className="bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                    >
                        Find a Service
                    </Link>
                    <Link
                        href="/providers/register"
                        className="border-2 border-white text-white hover:bg-white hover:text-tolo-green font-semibold px-6 py-3 rounded-xl transition"
                    >
                        Become a Provider
                    </Link>
                </div>
            </div>
        </section>
    );
}