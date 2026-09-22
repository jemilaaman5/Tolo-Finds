import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Play, X, Sparkles } from 'lucide-react';

interface AdvertisementData {
    id: number;
    title: string;
    description: string;
    image: string | null;
    video_url?: string | null;
    link_url: string | null;
    cta_text: string | null;
}

interface AdProps {
    ad: AdvertisementData | null;
}

function extractYouTubeId(url?: string | null): string | null {
    if (!url) return null;
    const m = url.match(
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/
    );
    return m?.[1] ?? null;
}

export default function AdvertisementBanner({ ad }: AdProps) {
    const prefersReducedMotion = useReducedMotion();
    const [videoOpen, setVideoOpen] = useState(false);

    const youtubeId = useMemo(
        () => extractYouTubeId(ad?.video_url ?? null),
        [ad?.video_url]
    );

    if (!ad) return null;

    const clickable = !!ad.link_url && !youtubeId;

    /* ---------- Animation variants ---------- */

    const containerVariants = {
        hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 24 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.6,
                ease: [0.22, 1, 0.36, 1] as const,
                staggerChildren: prefersReducedMotion ? 0 : 0.08,
            },
        },
    };

    const childVariants = {
        hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 12 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
        },
    };

    const imageVariants = {
        hidden: { opacity: 0, scale: prefersReducedMotion ? 1 : 1.06 },
        visible: {
            opacity: 1,
            scale: 1,
            transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
        },
    };

    /* ---------- Card content ---------- */

    const cardContent = (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            whileHover={
                prefersReducedMotion
                    ? undefined
                    : { y: -4, transition: { duration: 0.25 } }
            }
            className="group relative block overflow-hidden rounded-2xl border border-tolo-border bg-tolo-surface transition-shadow hover:border-tolo-green hover:shadow-xl"
        >
            <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
                {/* Left — Image / Video preview */}
                {(ad.image || youtubeId) && (
                    <motion.div
                        variants={imageVariants}
                        className="relative aspect-[16/9] overflow-hidden bg-tolo-bg-soft md:aspect-auto md:h-full"
                    >
                        {ad.image ? (
                            <img
                                src={ad.image}
                                alt={ad.title}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                <Sparkles className="h-12 w-12 text-tolo-green" />
                            </div>
                        )}

                        {/* Video play overlay — span, not button, so it never triggers the outer anchor */}
                        {youtubeId && (
                            <span
                                role="button"
                                tabIndex={0}
                                aria-label="Play video"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setVideoOpen(true);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setVideoOpen(true);
                                    }
                                }}
                                style={{ zIndex: 10 }}
                                className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 transition hover:bg-black/40"
                            >
                                <motion.span
                                    initial={{ scale: 0.9 }}
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.96 }}
                                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                                    className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 shadow-lg"
                                >
                                    <Play className="h-7 w-7 text-tolo-green" fill="currentColor" />
                                </motion.span>
                            </span>
                        )}
                    </motion.div>
                )}

                {/* Right — Text */}
                <div
                    className={`flex flex-col justify-center p-8 lg:p-10 ${
                        !ad.image && !youtubeId ? 'md:col-span-2' : ''
                    }`}
                >
                    <motion.span
                        variants={childVariants}
                        className="inline-block w-fit rounded-full border border-tolo-border bg-tolo-green-light px-3 py-1 text-xs font-semibold text-tolo-green"
                    >
                        Sponsored
                    </motion.span>

                    <motion.h3
                        variants={childVariants}
                        className="mt-3 text-2xl font-extrabold leading-tight text-tolo-text sm:text-3xl"
                    >
                        {ad.title}
                    </motion.h3>

                    {ad.description && (
                        <motion.p
                            variants={childVariants}
                            className="mt-3 line-clamp-3 text-sm leading-relaxed text-tolo-text-muted sm:text-base"
                        >
                            {ad.description}
                        </motion.p>
                    )}

                    {ad.cta_text && (
                        <motion.div variants={childVariants} className="mt-6">
                            <motion.span
                                whileHover={
                                    prefersReducedMotion ? undefined : { scale: 1.03 }
                                }
                                whileTap={
                                    prefersReducedMotion ? undefined : { scale: 0.97 }
                                }
                                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-tolo-green px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-tolo-green-dark"
                            >
                                {ad.cta_text}
                                <span aria-hidden>→</span>
                            </motion.span>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Animated accent line at the bottom */}
            <motion.div
                className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-tolo-green via-tolo-yellow to-tolo-green"
                initial={{ width: '0%' }}
                whileInView={{ width: '100%' }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
            />
        </motion.div>
    );

    /* ---------- Wrapper: anchor only when no video ---------- */

    const wrapper = clickable ? (
        <a
            href={`/ad/${ad.id}/click`}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
        >
            {cardContent}
        </a>
    ) : (
        <div className="block">{cardContent}</div>
    );

    return (
        <>
            {wrapper}

            {/* Lightbox for YouTube video */}
            {videoOpen && youtubeId && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
                    onClick={() => setVideoOpen(false)}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
                        className="relative w-full max-w-4xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            aria-label="Close video"
                            onClick={() => setVideoOpen(false)}
                            className="absolute -top-12 right-0 flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
                        >
                            <X className="h-4 w-4" />
                            Close
                        </button>

                        <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-2xl">
                            <iframe
                                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`}
                                title={ad.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                className="h-full w-full"
                            />
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </>
    );
}