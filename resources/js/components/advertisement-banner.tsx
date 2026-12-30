import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import type { AdvertisementData } from '@/types';

interface AdvertisementBannerProps {
    ad: AdvertisementData;
    placement?: 'top' | 'mid' | 'bottom';
}

export default function AdvertisementBanner({
    ad,
    placement = 'top',
}: AdvertisementBannerProps) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const mediaRef = useRef<HTMLDivElement>(null);
    const tracked = useRef(false);

    const [inView, setInView] = useState(false);

    /* ── Impression tracking ── */
    useEffect(() => {
        if (!ref.current || tracked.current) return;
        const el = ref.current;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && !tracked.current) {
                        tracked.current = true;
                        fetch(`/ads/${ad.id}/impression`, {
                            method: 'POST',
                            headers: {
                                'X-CSRF-TOKEN':
                                    (
                                        document.querySelector(
                                            'meta[name="csrf-token"]'
                                        ) as HTMLMetaElement
                                    )?.content || '',
                                'Content-Type': 'application/json',
                            },
                            keepalive: true,
                        }).catch(() => {});
                    }
                });
            },
            { threshold: 0.5 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [ad.id]);

    /* ── Autoplay video when in view ── */
    useEffect(() => {
        if (!mediaRef.current || !ad.youtube_id || reduce) return;
        const el = mediaRef.current;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => setInView(entry.isIntersecting));
            },
            { threshold: 0.6 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [ad.youtube_id, reduce]);

    const isPremium =
        ad.boost_tier === 'top_banner' ||
        ad.boost_tier === 'premium' ||
        ad.boost_tier === 'featured';

    const tierLabel =
        ad.boost_tier === 'top_banner'
            ? 'Top Sponsored'
            : ad.boost_tier === 'premium'
            ? 'Premium'
            : ad.boost_tier === 'featured'
            ? 'Featured'
            : 'Sponsored';

    const youtubeEmbed = ad.youtube_id
        ? `https://www.youtube.com/embed/${ad.youtube_id}?autoplay=1&mute=1&loop=1&playlist=${ad.youtube_id}&controls=0&modestbranding=1&rel=0&playsinline=1`
        : null;

    const showVideo = youtubeEmbed && inView;

    return (
        <section
            ref={ref}
            className={`relative py-10 ${
                placement === 'top' || placement === 'bottom'
                    ? 'bg-tolo-bg'
                    : 'bg-tolo-green-light'
            }`}
            aria-label={`Advertisement: ${ad.title ?? 'Sponsored'}`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={reduce ? false : { opacity: 0, y: 15 }}
                    whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative group overflow-hidden rounded-2xl border transition-all duration-500 ${
                        isPremium
                            ? 'border-tolo-green/50 shadow-[0_0_30px_-8px_rgba(34,197,94,0.4)] hover:shadow-[0_0_45px_-8px_rgba(34,197,94,0.6)]'
                            : 'border-tolo-border hover:border-tolo-green hover:shadow-lg'
                    } bg-tolo-surface`}
                >
                    {/* Sponsored label */}
                    <div className="absolute top-4 right-4 z-20 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-tolo-yellow animate-pulse" />
                        {tierLabel}
                    </div>

                    <div className="grid md:grid-cols-[40%_60%] gap-0">
                        {/* ── Media ── */}
                        <div
                            ref={mediaRef}
className="relative block aspect-[16/10] md:aspect-auto md:min-h-[420px] overflow-hidden bg-tolo-bg-soft"                        >
                            {ad.cover_url ? (
                                <img
                                    src={ad.cover_url}
                                    alt={ad.title ?? 'Advertisement'}
                                    loading="lazy"
                                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
                                        showVideo
                                            ? 'opacity-0 scale-105'
                                            : 'opacity-100 group-hover:scale-105'
                                    }`}
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                    <span className="text-5xl font-extrabold text-tolo-green">
                                        {ad.title?.charAt(0) ?? '?'}
                                    </span>
                                </div>
                            )}

                            {showVideo && (
                                <div className="absolute inset-0">
                                    <iframe
                                        src={youtubeEmbed!}
                                        title={ad.title ?? 'Advertisement'}
                                        className="w-full h-full pointer-events-none"
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                </div>
                            )}

                            {ad.youtube_id && !showVideo && (
                                <div className="absolute bottom-3 left-3 z-10 px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-semibold flex items-center gap-1">
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                    Video
                                </div>
                            )}

                            <Link
                                href={`/ads/${ad.id}`}
                                aria-label={`View ${ad.title ?? 'advertisement'}`}
                                className="absolute inset-0 z-10"
                            />

                            <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 shadow-[inset_0_0_60px_rgba(34,197,94,0.25)] pointer-events-none z-10" />
                        </div>

                        {/* ── Content ── */}
                        <div className="p-6 sm:p-8 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center gap-3 flex-wrap text-xs text-tolo-text-muted mb-3">
                                    {ad.category && (
                                        <span className="px-2 py-0.5 rounded-full bg-tolo-green-light text-tolo-green font-semibold">
                                            {ad.category}
                                        </span>
                                    )}
                                    {ad.location_label && (
                                        <span className="flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {ad.location_label}
                                        </span>
                                    )}
                                </div>

                                <Link href={`/ads/${ad.id}`}>
                                    <h3 className="text-xl sm:text-2xl font-extrabold text-tolo-text group-hover:text-tolo-green transition-colors leading-tight">
                                        {ad.title ?? 'Untitled offer'}
                                    </h3>
                                </Link>

                                {ad.description && (
                                    <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed line-clamp-2">
                                        {ad.description}
                                    </p>
                                )}

                                <div className="mt-4 flex items-center gap-3 flex-wrap">
                                    <span className="text-base font-bold text-tolo-green">
                                        {ad.price_label}
                                    </span>
                                    {ad.tags?.slice(0, 3).map((tag) => (
                                        <span
                                            key={tag}
                                            className="px-2 py-0.5 rounded-full bg-tolo-bg-soft border border-tolo-border text-[11px] text-tolo-text-muted"
                                        >
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="mt-5 flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/ads/${ad.id}`}
                                    className="inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-5 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-tolo-green/30"
                                >
                                    View Details
                                </Link>

                                {ad.action_buttons?.includes('call') && ad.phone && (
                                    <a
                                        href={`tel:${ad.phone}`}
                                        aria-label="Call advertiser"
                                        className="inline-flex items-center gap-2 border border-tolo-border hover:border-tolo-green text-tolo-text hover:text-tolo-green px-4 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                    >
                                        <Phone className="w-4 h-4" />
                                        <span className="hidden sm:inline">Call</span>
                                    </a>
                                )}

                                {ad.action_buttons?.includes('whatsapp') && ad.whatsapp && (
                                    <a
                                        href={`https://wa.me/${ad.whatsapp.replace(/\D/g, '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="WhatsApp advertiser"
                                        className="inline-flex items-center gap-2 border border-tolo-border hover:border-tolo-green text-tolo-text hover:text-tolo-green px-4 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                    >
                                        <MessageCircle className="w-4 h-4" />
                                        <span className="hidden sm:inline">WhatsApp</span>
                                    </a>
                                )}

                                {/* 🔐 BOOK NOW → route through backend for auth check */}
                                {ad.action_buttons?.includes('booking') && (
                                    <Link
                                        href={`/ads/${ad.id}/book`}
                                        className="inline-flex items-center gap-2 border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white px-4 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                    >
                                        Book Now
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}