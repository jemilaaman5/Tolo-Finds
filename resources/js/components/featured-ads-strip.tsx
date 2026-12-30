import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import type { AdvertisementData } from '@/types';
import { fadeUp, staggerContainer, viewportOnce } from '@/lib/motion';

/* ══════════════════════════════════════════════════════════════
   FEATURED ADS STRIP
   ══════════════════════════════════════════════════════════════ */

interface FeaturedAdsStripProps {
    ads: AdvertisementData[];
    title?: string;
    subtitle?: string;
}

export default function FeaturedAdsStrip({
    ads,
    title = 'Featured Offers',
    subtitle = 'Hand-picked deals and promotions from our trusted partners.',
}: FeaturedAdsStripProps) {
    const reduce = useReducedMotion();
    const safeAds = Array.isArray(ads) ? ads : [];

    if (safeAds.length === 0) return null;

    return (
        <section className="py-16 lg:py-20 bg-tolo-bg relative overflow-hidden">
            {/* Ambient lamp glow background */}
            <div
                aria-hidden
                className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-40 pointer-events-none opacity-40"
                style={{
                    background:
                        'radial-gradient(ellipse at top, rgba(34,197,94,0.25), transparent 70%)',
                    filter: 'blur(30px)',
                }}
            />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    className="flex items-end justify-between mb-10 flex-wrap gap-4"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={fadeUp}
                >
                    <div>
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tolo-green/10 border border-tolo-green/30 text-xs font-semibold text-tolo-green mb-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-tolo-green animate-pulse" />
                            Sponsored
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                            {title}
                        </h2>
                        <p className="mt-2 text-tolo-text-muted">{subtitle}</p>
                    </div>
                    <Link
                        href="/ads"
                        className="text-sm font-semibold text-tolo-green hover:text-tolo-green-dark underline underline-offset-4"
                    >
                        Browse all ads →
                    </Link>
                </motion.div>

                <motion.div
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                    initial={reduce ? false : 'hidden'}
                    whileInView={reduce ? undefined : 'visible'}
                    viewport={viewportOnce}
                    variants={staggerContainer}
                >
                    {safeAds.slice(0, 6).map((ad) => (
                        <FeaturedAdCard key={ad.id} ad={ad} />
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

/* ══════════════════════════════════════════════════════════════
   FEATURED AD CARD WITH HOVER VIDEO
   ══════════════════════════════════════════════════════════════ */

function FeaturedAdCard({ ad }: { ad: AdvertisementData }) {
    const isFeatured = ad.is_featured;
    const [isHovering, setIsHovering] = useState(false);

    const youtubeEmbed = ad.youtube_id
        ? `https://www.youtube.com/embed/${ad.youtube_id}?autoplay=1&mute=1&loop=1&playlist=${ad.youtube_id}&controls=0&modestbranding=1&rel=0&playsinline=1`
        : null;

    const showVideo = youtubeEmbed && isHovering;

    return (
        <motion.article
            variants={fadeUp}
            whileHover={{ y: -8, transition: { duration: 0.25 } }}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            className={`group relative bg-tolo-surface border rounded-2xl overflow-hidden flex flex-col transition-all duration-300 ${
                isFeatured
                    ? 'border-tolo-green/60 shadow-[0_0_25px_-5px_rgba(34,197,94,0.4)] hover:shadow-[0_0_35px_-5px_rgba(34,197,94,0.6)]'
                    : 'border-tolo-border hover:border-tolo-green hover:shadow-lg'
            }`}
        >
            {/* Featured badge */}
            {isFeatured && (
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

            {/* 🎬 Media area — cover image OR autoplay video on hover */}
            <Link href={`/ads/${ad.id}`} className="block relative">
                <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft relative">
                    {/* Cover image (hidden when video is playing) */}
                    {ad.cover_url ? (
                        <img
                            src={ad.cover_url}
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
                            title={ad.title?.charAt(0)}
                            className="absolute inset-0 w-full h-full"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    )}

                    {/* Video badge — shown when no video is playing */}
                    {ad.youtube_id && !showVideo && (
                        <div className="absolute bottom-3 left-3 z-10 px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-semibold flex items-center gap-1 transition-opacity duration-300 group-hover:opacity-0">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            Video
                        </div>
                    )}

                    {/* Lamp glow on hover */}
                    <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[inset_0_0_40px_rgba(34,197,94,0.25)] pointer-events-none z-10" />
                </div>
            </Link>

            {/* Content */}
            <div className="p-5 flex-1 flex flex-col">
                {ad.location_label && (
                    <div className="flex items-center gap-1.5 text-xs text-tolo-text-muted mb-2">
                        <MapPin className="w-3.5 h-3.5 text-tolo-green" />
                        <span className="truncate">{ad.location_label}</span>
                    </div>
                )}

                <Link href={`/ads/${ad.id}`}>
                    <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors leading-snug line-clamp-2">
                        {ad.title}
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
                                href={`https://wa.me/${ad.whatsapp.replace(/\D/g, '')}`}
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
            </div>
        </motion.article>
    );
}