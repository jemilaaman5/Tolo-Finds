import SiteLayout from '@/layouts/site-layout';
import { Head, Link } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { useServiceCategories } from '@/hooks/useServiceCategories';
import CategoryCard from '@/components/category-card';
import AdvertisementBanner from '@/components/advertisement-banner';
import FeaturedAdsStrip from '@/components/featured-ads-strip';
import type {
    Partner,
    ServiceCategory,
    AdvertisementData,
} from '@/types';
import {
    fadeUp,
    staggerContainer,
    scaleIn,
    viewportOnce,
} from '@/lib/motion';

/* ══════════════════════════════════════════════════════════════
   HERO SLIDESHOW CONFIG
   ══════════════════════════════════════════════════════════════ */

const HERO_IMAGES = [
    '/images/img1.png',
    '/images/img2.png',
    '/images/img3.png',
    '/images/img4.png',
];

const SLIDE_DURATION = 6000;
const CROSSFADE_MS   = 1800;

/* ══════════════════════════════════════════════════════════════
   SMART TEXT ANIMATION CONFIG
   ══════════════════════════════════════════════════════════════ */

// The sentences that will be typed out sequentially.
const ROTATING_SENTENCES = [
    'Find Trusted.',
    'Book Easily.',
    'Get It Done.',
];

/* ══════════════════════════════════════════════════════════════
   TYPES
   ══════════════════════════════════════════════════════════════ */

interface NewsItem {
    id: number;
    title: string;
    category: string | null;
    short_description: string | null;
    banner_url: string | null;
    pin_to_home: boolean;
    published_at: string | null;
}

interface Props {
    partners: Partner[];
    categories: ServiceCategory[];
    topAd?: AdvertisementData | null;
    midAd?: AdvertisementData | null;
    featuredAds?: AdvertisementData[];
    bottomAd?: AdvertisementData | null;
    latestNews?: NewsItem[];
}

/* ══════════════════════════════════════════════════════════════
   PAGE
   ══════════════════════════════════════════════════════════════ */

export default function Welcome({
    partners,
    categories = [],
    topAd,
    midAd,
    featuredAds = [],
    bottomAd,
    latestNews = [],
}: Props) {
    return (
        <>
            <Head title="Search Local Services in Ethiopia" />
            <SiteLayout>
                <Hero />

                {/* 1️⃣ TOP BANNER */}
                {topAd && <AdvertisementBanner ad={topAd} placement="top" />}

                <FeaturedCategories categories={categories} />
                <HowItWorks />

                {/* 2️⃣ FEATURED ADS GRID */}
                {featuredAds.length > 0 && (
                    <FeaturedAdsStrip
                        ads={featuredAds}
                        title="Featured Offers"
                        subtitle="Hand-picked deals and promotions from our trusted partners."
                    />
                )}

                <Partners partners={partners} />

                {/* 2️⃣b LATEST NEWS */}
                {latestNews.length > 0 && <LatestNewsSection news={latestNews} />}

                {/* 3️⃣ MID CONTENT BANNER */}
                {midAd && <AdvertisementBanner ad={midAd} placement="mid" />}

                {/* 4️⃣ BOTTOM BANNER */}
                {bottomAd && <AdvertisementBanner ad={bottomAd} placement="bottom" />}

                <CTASection />
            </SiteLayout>
        </>
    );
}

/* ══════════════════════════════════════════════════════════════
   SMART TEXT ANIMATION
   Types out the slogan letter-by-letter, pauses, then deletes it
   before moving to the next sentence. Includes a blinking cursor.
   ══════════════════════════════════════════════════════════════ */

function SmartTextAnimation({ reduce }: { reduce: boolean }) {
    const [index, setIndex] = useState(0);
    const [subIndex, setSubIndex] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);
    const [blink, setBlink] = useState(true);

    // Typing / Deleting logic
    useEffect(() => {
        if (reduce) return;

        const currentSentence = ROTATING_SENTENCES[index];

        // If we've finished typing the sentence, wait before deleting
        if (!isDeleting && subIndex === currentSentence.length) {
            const timeout = setTimeout(() => setIsDeleting(true), 2500);
            return () => clearTimeout(timeout);
        }

        // If we've finished deleting, move to next sentence
        if (isDeleting && subIndex === 0) {
            setIsDeleting(false);
            setIndex((prev) => (prev + 1) % ROTATING_SENTENCES.length);
            return;
        }

        // Typing speed vs Deleting speed
        const timeout = setTimeout(
            () => {
                setSubIndex((prev) => prev + (isDeleting ? -1 : 1));
            },
            isDeleting ? 30 : Math.random() * 60 + 60 // slightly slower for reading
        );

        return () => clearTimeout(timeout);
    }, [subIndex, isDeleting, index, reduce]);

    // Cursor blinking logic
    useEffect(() => {
        if (reduce) return;
        const interval = setInterval(() => setBlink((v) => !v), 500);
        return () => clearInterval(interval);
    }, [reduce]);

    if (reduce) {
        return <span className="text-tolo-yellow">{ROTATING_SENTENCES[0]}</span>;
    }

    return (
        <span className="relative inline-flex items-center text-tolo-yellow">
            {ROTATING_SENTENCES[index].substring(0, subIndex)}
            <motion.span
                aria-hidden
                className="ml-1 inline-block h-[0.8em] w-[4px] bg-tolo-yellow"
                animate={{ opacity: blink ? 1 : 0 }}
                transition={{ duration: 0.1 }}
            />
        </span>
    );
}

/* ══════════════════════════════════════════════════════════════
   HERO
   Full-width hero with crossfading background images, animated
   floating particles, and a smart typing headline.
   ══════════════════════════════════════════════════════════════ */

function Hero() {
    const [slide, setSlide] = useState(0);
    const reduce = useReducedMotion();

    // Auto-advance slideshow (unless reduced-motion).
    useEffect(() => {
        if (reduce) return;
        const id = setInterval(() => {
            setSlide((i) => (i + 1) % HERO_IMAGES.length);
        }, SLIDE_DURATION);
        return () => clearInterval(id);
    }, [reduce]);

    // Stagger container for hero content entrance.
    const heroStagger = {
        hidden: {},
        visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
    };

    // Individual hero child fade-up (disabled when reduced-motion).
    const heroChild = reduce
        ? { hidden: {}, visible: {} }
        : {
              hidden: { opacity: 0, y: 20 },
              visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
              },
          };

    return (
        <section className="relative overflow-hidden bg-tolo-bg">
            {/* Background slideshow layers */}
            <div className="absolute inset-0" aria-hidden="true">
                {HERO_IMAGES.map((src, i) => (
                    <div
                        key={src}
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat will-change-[opacity,transform]"
                        style={{
                            backgroundImage: `url('${src}')`,
                            opacity: i === slide ? 1 : 0,
                            transform: i === slide ? 'scale(1.06)' : 'scale(1)',
                            filter: 'brightness(1.08) saturate(1.12)',
                            transition: `opacity ${CROSSFADE_MS}ms ease-in-out, transform ${
                                SLIDE_DURATION + CROSSFADE_MS
                            }ms linear`,
                        }}
                    />
                ))}
            </div>

            {/* Dark gradient overlay for text readability */}
            <div
                className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent"
                aria-hidden="true"
            />

            {/* Floating particles (skipped when reduced-motion) */}
            {!reduce && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                    {[
                        { top: '18%', left: '8%',  size: 6, delay: 0,   duration: 6 },
                        { top: '72%', left: '18%', size: 4, delay: 1.2, duration: 7 },
                        { top: '30%', left: '82%', size: 5, delay: 0.6, duration: 8 },
                        { top: '62%', left: '88%', size: 3, delay: 2,   duration: 5 },
                        { top: '45%', left: '60%', size: 4, delay: 1.5, duration: 6.5 },
                    ].map((p, i) => (
                        <motion.span
                            key={i}
                            className="absolute rounded-full bg-tolo-yellow/70 shadow-[0_0_12px_4px_rgba(250,204,21,0.5)]"
                            style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
                            animate={{ y: [0, -18, 0], opacity: [0.3, 1, 0.3], scale: [1, 1.3, 1] }}
                            transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
                        />
                    ))}
                </div>
            )}

            {/* Hero content */}
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-36">
                <motion.div className="max-w-3xl" initial="hidden" animate="visible" variants={heroStagger}>
                    {/* "Now live" badge */}
                    <motion.span
                        variants={heroChild}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 text-xs font-semibold text-white mb-6"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-tolo-yellow animate-pulse" />
                        Now live in Addis Ababa
                    </motion.span>

                    {/* Main headline with Smart Text Animation */}
                    <motion.h1
                        variants={heroChild}
                        className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1] drop-shadow-lg"
                    >
                        <span className="block mb-2">TOLO Finds.</span>
                        {/* 
                          We use min-h to reserve vertical space so the layout 
                          doesn't jump as the text is typed and deleted. 
                        */}
                        <span className="block text-4xl sm:text-5xl lg:text-6xl min-h-[1.2em]">
                            <SmartTextAnimation reduce={!!reduce} />
                        </span>
                    </motion.h1>

                    {/* Subheadline */}
                    <motion.p variants={heroChild} className="mt-8 text-lg sm:text-xl text-white/90 max-w-xl leading-relaxed drop-shadow">
                        Discover verified local service providers in Addis Ababa. Book in minutes and pay securely in the app.
                    </motion.p>

                    {/* Primary CTAs */}
                    <motion.div variants={heroChild} className="mt-10 flex flex-wrap items-center gap-4">
                        <Link
                            href="/services"
                            className="inline-flex items-center justify-center rounded-xl bg-tolo-green px-8 py-4 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-tolo-green-dark hover:shadow-tolo-green/30"
                        >
                            Browse Services
                        </Link>
                        <Link
                            href="/providers/register"
                            className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:text-tolo-green"
                        >
                            Become a Provider
                        </Link>
                    </motion.div>
                </motion.div>
            </div>

            {/* Slide indicator dots */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                {HERO_IMAGES.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        aria-label={`Show slide ${i + 1}`}
                        onClick={() => setSlide(i)}
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                            i === slide ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                        }`}
                    />
                ))}
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   FEATURED CATEGORIES
   ══════════════════════════════════════════════════════════════ */

function FeaturedCategories({ categories: propCategories }: { categories?: ServiceCategory[] }) {
    const { categories: hookCategories } = useServiceCategories();

    const categories: ServiceCategory[] =
        propCategories && propCategories.length > 0 ? propCategories : hookCategories;

    const featured: ServiceCategory[] = Array.isArray(categories) ? categories.slice(0, 4) : [];

    const reduce = useReducedMotion();

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    className="text-center max-w-2xl mx-auto mb-12"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        Core Services Categories
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">
                        Professional help for every corner of your home, office, and daily life.
                    </p>
                </motion.div>

                {featured.length === 0 ? (
                    <div className="text-center py-12 bg-tolo-bg-soft border border-tolo-border rounded-2xl max-w-2xl mx-auto">
                        <div className="text-4xl mb-3">🔍</div>
                        <h3 className="font-bold text-lg text-tolo-text">No categories yet</h3>
                        <p className="mt-2 text-sm text-tolo-text-muted">
                            Service categories will appear here as soon as they are added.
                        </p>
                    </div>
                ) : (
                    <motion.div
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
                        initial={reduce ? false : 'hidden'}
                        whileInView={reduce ? undefined : 'visible'}
                        viewport={viewportOnce}
                        variants={staggerContainer}
                    >
                        {featured.map((cat) => (
                            <motion.div key={cat.slug} variants={scaleIn}>
                                <CategoryCard category={cat} />
                            </motion.div>
                        ))}
                    </motion.div>
                )}

                <motion.div
                    className="text-center mt-10"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <Link
                        href="/services"
                        className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                    >
                        View All {categories.length} Categories
                    </Link>
                </motion.div>
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   HOW IT WORKS
   ══════════════════════════════════════════════════════════════ */

const STEPS = [
    { n: '1', title: 'Search & Compare', desc: 'Enter your requirement and browse through profiles of verified local experts.' },
    { n: '2', title: 'Book with Confidence', desc: 'Review ratings, clear pricing, and book your service instantly.' },
    { n: '3', title: 'Get It Done', desc: 'Sit back while professional service providers handle the job safely and efficiently.' },
];

function HowItWorks() {
    const reduce = useReducedMotion();

    return (
        <section className="py-16 lg:py-20 bg-tolo-green-light">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    className="text-center max-w-2xl mx-auto mb-14"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        How TOLO Finds Works
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">
                        Getting trusted help in three simple steps.
                    </p>
                </motion.div>

                <motion.div
                    className="grid grid-cols-1 md:grid-cols-3 gap-8"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={staggerContainer}
                >
                    {STEPS.map((s) => (
                        <motion.div
                            key={s.n}
                            variants={fadeUp}
                            whileHover={{ y: -6, transition: { duration: 0.25 } }}
                            className="bg-tolo-surface rounded-2xl p-8 border border-tolo-border shadow-sm"
                        >
                            <motion.div
                                className="w-14 h-14 rounded-full bg-tolo-green text-white text-xl font-extrabold flex items-center justify-center mb-5"
                                whileHover={{ scale: 1.1, rotate: -5 }}
                                transition={{ duration: 0.25 }}
                            >
                                {s.n}
                            </motion.div>
                            <h3 className="font-bold text-xl text-tolo-text">{s.title}</h3>
                            <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">{s.desc}</p>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.div
                    className="text-center mt-12"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <Link
                        href="/guides/how-it-works"
                        className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                    >
                        Learn More
                    </Link>
                </motion.div>
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   LATEST NEWS
   ══════════════════════════════════════════════════════════════ */

function LatestNewsSection({ news }: { news: NewsItem[] }) {
    const reduce = useReducedMotion();

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    className="flex items-end justify-between mb-10 flex-wrap gap-4"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <div>
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tolo-yellow/15 border border-tolo-yellow/30 text-xs font-semibold text-tolo-yellow mb-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-tolo-yellow animate-pulse" />
                            TOLO News
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                            Latest Updates
                        </h2>
                        <p className="mt-2 text-tolo-text-muted">
                            Announcements, promos, and important updates from TOLO Finds.
                        </p>
                    </div>
                    <Link
                        href="/news"
                        className="text-sm font-semibold text-tolo-green hover:text-tolo-green-dark underline underline-offset-4"
                    >
                        View all news →
                    </Link>
                </motion.div>

                <motion.div
                    className="grid grid-cols-1 md:grid-cols-3 gap-6"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={staggerContainer}
                >
                    {news.map((post) => (
                        <motion.article
                            key={post.id}
                            variants={fadeUp}
                            whileHover={{ y: -8, transition: { duration: 0.25 } }}
                            className="group relative bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg transition-all flex flex-col"
                        >
                            {post.pin_to_home && (
                                <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-tolo-yellow px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-md">
                                    📌 Pinned
                                </span>
                            )}

                            <Link href={`/news/${post.id}`} className="block">
                                <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft">
                                    {post.banner_url ? (
                                        <img
                                            src={post.banner_url}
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
                                    {post.published_at && (
                                        <span>
                                            {new Date(post.published_at).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                            })}
                                        </span>
                                    )}
                                </div>

                                <Link href={`/news/${post.id}`}>
                                    <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors leading-snug line-clamp-2">
                                        {post.title}
                                    </h3>
                                </Link>

                                {post.short_description && (
                                    <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2 flex-1">
                                        {post.short_description}
                                    </p>
                                )}

                                <Link
                                    href={`/news/${post.id}`}
                                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tolo-green hover:text-tolo-green-dark transition-colors"
                                >
                                    Read more →
                                </Link>
                            </div>
                        </motion.article>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   PARTNERS
   ══════════════════════════════════════════════════════════════ */

function Partners({ partners }: { partners: Partner[] }) {
    const safePartners: Partner[] = Array.isArray(partners) ? partners : [];
    const reduce = useReducedMotion();

    const containerRef = useRef<HTMLDivElement>(null);
    const singleRowRef = useRef<HTMLDivElement>(null);
    const [shouldMarquee, setShouldMarquee] = useState(false);

    useEffect(() => {
        const container = containerRef.current;
        const row = singleRowRef.current;
        if (!container || !row) return;

        const measure = () => {
            const overflows = row.scrollWidth > container.clientWidth;
            setShouldMarquee(overflows);
        };

        measure();

        const ro = new ResizeObserver(measure);
        ro.observe(container);
        ro.observe(row);

        return () => ro.disconnect();
    }, [safePartners.length]);

    if (safePartners.length === 0) return null;

    const displayList = shouldMarquee ? [...safePartners, ...safePartners] : safePartners;

    const renderCard = (p: Partner, key: string) => {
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
            <a key={key} href={p.website_url} target="_blank" rel="noopener noreferrer">
                {inner}
            </a>
        ) : (
            <div key={key}>{inner}</div>
        );
    };

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
                <motion.div
                    className="text-center max-w-2xl mx-auto"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                        Trusted Partners
                    </h2>
                    <p className="mt-3 text-tolo-text-muted">
                        Real stories from partners and businesses building with TOLO Finds every day.
                    </p>
                </motion.div>
            </div>

            <div ref={containerRef} className="relative">
                <div
                    ref={singleRowRef}
                    aria-hidden
                    className="flex flex-nowrap gap-6 w-max pointer-events-none"
                    style={{
                        position: 'absolute',
                        visibility: 'hidden',
                        whiteSpace: 'nowrap',
                        top: 0,
                        left: 0,
                    }}
                >
                    {safePartners.map((p, i) => renderCard(p, `measure-${p.id}-${i}`))}
                </div>

                {reduce || !shouldMarquee ? (
                    <div className="flex flex-nowrap justify-center gap-6 px-4 sm:px-6 lg:px-8 overflow-hidden">
                        {safePartners.map((p, i) => renderCard(p, `${p.id}-${i}`))}
                    </div>
                ) : (
                    <motion.div
                        className="flex flex-nowrap gap-6 w-max"
                        animate={{ x: ['0%', '-50%'] }}
                        transition={{
                            duration: safePartners.length * 4,
                            ease: 'linear',
                            repeat: Infinity,
                        }}
                    >
                        {displayList.map((p, i) => renderCard(p, `${p.id}-${i}`))}
                    </motion.div>
                )}
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   FINAL CTA
   ══════════════════════════════════════════════════════════════ */

function CTASection() {
    const reduce = useReducedMotion();

    return (
        <section className="relative overflow-hidden py-16 lg:py-20 bg-tolo-green-light">
            {!reduce && (
                <>
                    <motion.div
                        className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-white/10 blur-3xl"
                        animate={{ x: [0, 40, 0], y: [0, 20, 0] }}
                        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                        aria-hidden
                    />
                    <motion.div
                        className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-tolo-yellow/20 blur-3xl"
                        animate={{ x: [0, -40, 0], y: [0, -20, 0] }}
                        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                        aria-hidden
                    />
                </>
            )}

            <motion.div
                className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
                initial={reduce ? false : 'hidden'}
                whileInView={reduce ? undefined : 'visible'}
                viewport={viewportOnce}
                variants={staggerContainer}
            >
                <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                    Ready to get things done?
                </motion.h2>
                <motion.p variants={fadeUp} className="mt-4 text-tolo-text">
                    Join thousands of customers and providers building trust across Ethiopia.
                </motion.p>
                <motion.div variants={fadeUp} className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                    <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                        <Link
                            href="/services"
                            className="block bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Find a Service
                        </Link>
                    </motion.div>
                    <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                        <Link
                            href="/providers/register"
                            className="block border-2 border-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Become a Provider
                        </Link>
                    </motion.div>
                </motion.div>
            </motion.div>
        </section>
    );
}