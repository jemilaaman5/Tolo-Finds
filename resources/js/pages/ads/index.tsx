import SiteLayout from '@/layouts/site-layout';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import type { AdvertisementData } from '@/types';
import { fadeUp, staggerContainer, viewportOnce } from '@/lib/motion';

/* ══════════════════════════════════════════════════════════════
   PROPS
   ══════════════════════════════════════════════════════════════ */

interface Props {
    ads: {
        data: AdvertisementData[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
}

/* ══════════════════════════════════════════════════════════════
   PAGE
   ══════════════════════════════════════════════════════════════ */

export default function AdsIndex({ ads }: Props) {
    const reduce = useReducedMotion();

    return (
        <>
            <Head title="All Sponsored Ads — TOLO Finds" />
            <SiteLayout>
                {/* ═══ Header ═══ */}
                <section className="relative overflow-hidden bg-tolo-green text-white py-16 lg:py-20">
                    <div
                        aria-hidden
                        className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-40 pointer-events-none opacity-40"
                        style={{
                            background:
                                'radial-gradient(ellipse at top, rgba(255,255,255,0.3), transparent 70%)',
                            filter: 'blur(30px)',
                        }}
                    />
                    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                        <motion.span
                            initial={reduce ? false : { opacity: 0, y: 10 }}
                            animate={reduce ? undefined : { opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 text-xs font-semibold mb-4"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-tolo-yellow animate-pulse" />
                            {ads.total} active offers
                        </motion.span>
                        <motion.h1
                            initial={reduce ? false : { opacity: 0, y: 15 }}
                            animate={reduce ? undefined : { opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight"
                        >
                            Sponsored Offers
                        </motion.h1>
                        <motion.p
                            initial={reduce ? false : { opacity: 0, y: 15 }}
                            animate={reduce ? undefined : { opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="mt-3 text-white/85 max-w-2xl mx-auto"
                        >
                            Promotions, deals, and services from trusted partners across
                            Ethiopia.
                        </motion.p>
                    </div>
                </section>

                {/* ═══ Grid ═══ */}
                <section className="py-14 lg:py-16 bg-tolo-bg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        {ads.data.length === 0 ? (
                            <div className="text-center py-16 bg-tolo-bg-soft border border-tolo-border rounded-2xl max-w-2xl mx-auto">
                                <div className="text-4xl mb-3">📭</div>
                                <h3 className="font-bold text-lg text-tolo-text">
                                    No ads available
                                </h3>
                                <p className="mt-2 text-sm text-tolo-text-muted">
                                    Check back soon — new offers are added regularly.
                                </p>
                                <Link
                                    href="/"
                                    className="inline-block mt-6 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                                >
                                    Back Home
                                </Link>
                            </div>
                        ) : (
                            <motion.div
                                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                                initial={reduce ? false : 'hidden'}
                                whileInView={reduce ? undefined : 'visible'}
                                viewport={viewportOnce}
                                variants={staggerContainer}
                            >
                                {ads.data.map((ad) => (
                                    <AdCard key={ad.id} ad={ad} />
                                ))}
                            </motion.div>
                        )}

                        {/* ═══ Pagination ═══ */}
                        {ads.last_page > 1 && (
                            <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
                                {ads.links.map((link, i) => {
                                    if (!link.url) {
                                        return (
                                            <span
                                                key={i}
                                                className="px-3 py-2 text-sm text-tolo-text-muted opacity-50 cursor-not-allowed"
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        );
                                    }

                                    return (
                                        <Link
                                            key={i}
                                            href={link.url}
                                            preserveScroll
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                                                link.active
                                                    ? 'bg-tolo-green text-white shadow-lg shadow-tolo-green/30'
                                                    : 'bg-tolo-surface border border-tolo-border text-tolo-text hover:border-tolo-green hover:text-tolo-green'
                                            }`}
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>
            </SiteLayout>
        </>
    );
}

/* ══════════════════════════════════════════════════════════════
   AD CARD (with hover video + Book Now route)
   ══════════════════════════════════════════════════════════════ */

function AdCard({ ad }: { ad: AdvertisementData }) {
    const [isHovering, setIsHovering] = useState(false);

    const youtubeEmbed = ad.youtube_id
        ? `https://www.youtube.com/embed/${ad.youtube_id}?autoplay=1&mute=1&loop=1&playlist=${ad.youtube_id}&controls=0&modestbranding=1&rel=0&playsinline=1`
        : null;

    const showVideo = !!youtubeEmbed && isHovering;

    return (
        <motion.article
            variants={fadeUp}
            whileHover={{ y: -8, transition: { duration: 0.25 } }}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            className={`group relative bg-tolo-surface border rounded-2xl overflow-hidden flex flex-col transition-all duration-300 ${
                ad.is_featured
                    ? 'border-tolo-green/60 shadow-[0_0_25px_-5px_rgba(34,197,94,0.4)] hover:shadow-[0_0_35px_-5px_rgba(34,197,94,0.6)]'
                    : 'border-tolo-border hover:border-tolo-green hover:shadow-lg'
            }`}
        >
            {/* Featured badge */}
            {ad.is_featured && (
                <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-tolo-green text-white text-[10px] font-bold uppercase tracking-wider shadow-lg flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {ad.boost_tier === 'top_banner' ? 'Top Ad' : 'Featured'}
                </div>
            )}

            {/* Category tag */}
            {ad.category && (
                <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold">
                    {ad.category}
                </div>
            )}

            {/* 🎬 Media — cover image OR hover video */}
            <Link href={`/ads/${ad.id}`} className="block relative">
                <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft relative">
                    {ad.cover_url ? (
                        <img
                            src={ad.cover_url}
                            alt={ad.title ?? 'Advertisement'}
                            loading="lazy"
                            className={`w-full h-full object-cover transition-all duration-500 ${
                                showVideo
                                    ? 'opacity-0 scale-105'
                                    : 'opacity-100 group-hover:scale-105'
                            }`}
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                            <span className="text-4xl font-extrabold text-tolo-green">
                                {ad.title?.charAt(0) ?? '?'}
                            </span>
                        </div>
                    )}

                    {/* Autoplay YouTube iframe on hover */}
                    {showVideo && (
                        <iframe
                            key={`${ad.id}-hover-video`}
                            src={youtubeEmbed!}
                            title={ad.title ?? 'Advertisement'}
                            className="absolute inset-0 w-full h-full"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    )}

                    {/* Video badge */}
                    {ad.youtube_id && !showVideo && (
                        <div className="absolute bottom-3 left-3 z-10 px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-semibold flex items-center gap-1 transition-opacity duration-300 group-hover:opacity-0">
                            <svg
                                className="w-3 h-3"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            Video
                        </div>
                    )}

                    {/* Lamp glow on hover */}
                    <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[inset_0_0_40px_rgba(34,197,94,0.25)] pointer-events-none z-10" />
                </div>
            </Link>

            {/* Body */}
            <div className="p-5 flex-1 flex flex-col">
                {ad.location_label && (
                    <div className="flex items-center gap-1.5 text-xs text-tolo-text-muted mb-2">
                        <MapPin className="w-3.5 h-3.5 text-tolo-green" />
                        <span className="truncate">{ad.location_label}</span>
                    </div>
                )}

                <Link href={`/ads/${ad.id}`}>
                    <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors leading-snug line-clamp-2">
                        {ad.title ?? 'Untitled offer'}
                    </h3>
                </Link>

                {ad.description && (
                    <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2 flex-1">
                        {ad.description}
                    </p>
                )}

                {/* Price + actions */}
                <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-tolo-border">
                    <span className="text-sm font-bold text-tolo-green truncate">
                        {ad.price_label}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {ad.action_buttons?.includes('call') && ad.phone && (
                            <a
                                href={`tel:${ad.phone}`}
                                aria-label="Call"
                                title="Call"
                                className="w-8 h-8 rounded-full bg-tolo-green-light text-tolo-green flex items-center justify-center hover:bg-tolo-green hover:text-white transition-all duration-300 hover:scale-110"
                            >
                                <Phone className="w-4 h-4" />
                            </a>
                        )}
                        {ad.action_buttons?.includes('whatsapp') && ad.whatsapp && (
                            <a
                                href={`https://wa.me/${ad.whatsapp.replace(
                                    /\D/g,
                                    ''
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="WhatsApp"
                                title="WhatsApp"
                                className="w-8 h-8 rounded-full bg-tolo-green-light text-tolo-green flex items-center justify-center hover:bg-tolo-green hover:text-white transition-all duration-300 hover:scale-110"
                            >
                                <MessageCircle className="w-4 h-4" />
                            </a>
                        )}
                    </div>
                </div>

                {/* 🔐 Book Now — routes through backend for auth check */}
                {ad.action_buttons?.includes('booking') && (
                    <Link
                        href={`/ads/${ad.id}/book`}
                        className="mt-3 inline-flex items-center justify-center w-full border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                    >
                        Book Now
                    </Link>
                )}
            </div>
        </motion.article>
    );
}