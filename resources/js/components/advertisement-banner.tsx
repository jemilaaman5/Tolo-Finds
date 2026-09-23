import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Play, Sparkles, Volume2, VolumeX, X } from 'lucide-react';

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
    /** Show the ad as a popup modal on mount (for video ads) */
    asPopup?: boolean;
    /** Seconds before the X button becomes clickable */
    popupDelaySeconds?: number;
    /** Remembers this ad for N hours so it doesn't reopen on every page load */
    dismissForHours?: number;
}

function extractYouTubeId(url?: string | null): string | null {
    if (!url) return null;
    const m = url.match(
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/
    );
    return m?.[1] ?? null;
}

const STORAGE_PREFIX = 'ad_dismissed_';

export default function AdvertisementBanner({
    ad,
    asPopup = false,
    popupDelaySeconds = 5,
    dismissForHours = 6,
}: AdProps) {
    const prefersReducedMotion = useReducedMotion();
    const [videoOpen, setVideoOpen] = useState(false);       // manual click (inline card)
    const [popupOpen, setPopupOpen] = useState(false);
    const [muted, setMuted] = useState(true);
    const [canClose, setCanClose] = useState(popupDelaySeconds === 0);

    /* ───── Popup logic — only for video ads marked asPopup ───── */
    useEffect(() => {
        if (!ad || !asPopup) return;
        const youtubeId = extractYouTubeId(ad.video_url ?? null);
        if (!youtubeId) return;

        // Skip if user dismissed recently
        const key = `${STORAGE_PREFIX}${ad.id}`;
        const dismissedAt = Number(localStorage.getItem(key) ?? 0);
        const hoursSince = (Date.now() - dismissedAt) / 36e5;
        if (dismissedAt && hoursSince < dismissForHours) return;

        // Small delay so it doesn't fight the hero animation
        const openTimer = setTimeout(() => setPopupOpen(true), 1200);

        return () => clearTimeout(openTimer);
    }, [ad, asPopup, dismissForHours]);

    /* ───── Countdown for X button ───── */
    useEffect(() => {
        if (!popupOpen || popupDelaySeconds === 0) return;
        setCanClose(false);
        const t = setTimeout(() => setCanClose(true), popupDelaySeconds * 1000);
        return () => clearTimeout(t);
    }, [popupOpen, popupDelaySeconds]);

    /* ───── Lock body scroll while popup is open ───── */
    useEffect(() => {
        if (!popupOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [popupOpen]);

    /* ───── ESC key closes ───── */
    useEffect(() => {
        if (!popupOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && canClose) closePopup();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [popupOpen, canClose]);

    const closePopup = () => {
        if (!canClose) return;
        if (ad) {
            localStorage.setItem(`${STORAGE_PREFIX}${ad.id}`, String(Date.now()));
        }
        setPopupOpen(false);
    };

    if (!ad) return null;

    const youtubeId = extractYouTubeId(ad.video_url ?? null);
    const hasVideo = !!youtubeId;
    const clickable = !!ad.link_url && !hasVideo;

    /* ───── Shared video iframe ───── */
    const videoIframe = (key: string) =>
        youtubeId && (
            <iframe
                key={key}
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=${
                    muted ? 1 : 0
                }&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3`}
                title={ad.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                className="absolute inset-0 h-full w-full pointer-events-none"
            />
        );

    /* ───── Mute toggle button ───── */
    const muteButton = (
        <button
            type="button"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMuted((m) => !m);
            }}
            className="absolute bottom-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
        >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
    );

    /* ══════════════════════════════════════════════════════════
       POPUP MODE (for video ads)
       ══════════════════════════════════════════════════════════ */
    if (asPopup && hasVideo) {
        return (
            <>
                {/* Inline fallback card — visible when popup is closed */}
                <InlineCard
                    ad={ad}
                    onPlay={() => setPopupOpen(true)}
                    muted={muted}
                    setMuted={setMuted}
                />

                <AnimatePresence>
                    {popupOpen && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                            onClick={closePopup}
                        >
                            {/* Backdrop */}
                            <div
                                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                                aria-hidden
                            />

                            {/* Modal card */}
                            <motion.div
                                initial={{ scale: 0.94, opacity: 0, y: 12 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.94, opacity: 0, y: 12 }}
                                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                                className="relative w-full max-w-md sm:max-w-lg"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* Close button — disabled until countdown ends */}
                                <button
                                    type="button"
                                    onClick={closePopup}
                                    disabled={!canClose}
                                    aria-label={
                                        canClose
                                            ? 'Close advertisement'
                                            : `Close available in ${popupDelaySeconds}s`
                                    }
                                    className={`absolute -top-12 right-0 z-30 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg transition ${
                                        canClose
                                            ? 'bg-white/15 backdrop-blur-md hover:bg-white/25 cursor-pointer'
                                            : 'bg-white/5 backdrop-blur-md cursor-not-allowed opacity-60'
                                    }`}
                                >
                                    <X className="h-5 w-5" />

                                    {/* Countdown ring */}
                                    {!canClose && (
                                        <span className="absolute inset-0 rounded-full border-2 border-white/30">
                                            <motion.span
                                                className="absolute inset-0 rounded-full border-2 border-tolo-yellow"
                                                initial={{ pathLength: 0 }}
                                                animate={{ pathLength: 1 }}
                                                transition={{
                                                    duration: popupDelaySeconds,
                                                    ease: 'linear',
                                                }}
                                                style={{
                                                    clipPath: 'inset(0 0 0 0)',
                                                }}
                                            />
                                        </span>
                                    )}
                                </button>

                                <div className="overflow-hidden rounded-2xl border border-tolo-border bg-tolo-surface shadow-2xl">
                                    {/* Video area */}
                                    <div className="relative aspect-[9/16] max-h-[70vh] w-full overflow-hidden bg-black">
                                        {videoIframe(`popup-${ad.id}`)}
                                        {muteButton}

                                        <span className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                                            <Play className="h-3 w-3" fill="currentColor" />
                                            Sponsored
                                        </span>
                                    </div>

                                    {/* Text block */}
                                    <div className="p-5 sm:p-6">
                                        <h3 className="text-lg sm:text-xl font-extrabold text-tolo-text leading-tight">
                                            {ad.title}
                                        </h3>
                                        {ad.description && (
                                            <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2">
                                                {ad.description}
                                            </p>
                                        )}
                                        {ad.cta_text && ad.link_url && (
                                            <a
                                                href={`/ad/${ad.id}/click`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-tolo-green px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-tolo-green-dark"
                                            >
                                                {ad.cta_text}
                                                <span aria-hidden>→</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </>
        );
    }

    /* ══════════════════════════════════════════════════════════
       INLINE MODE (image ads and non-popup video ads)
       ══════════════════════════════════════════════════════════ */
    return (
        <InlineCard
            ad={ad}
            onPlay={() => setVideoOpen(true)}
            muted={muted}
            setMuted={setMuted}
        />
    );
}

/* ══════════════════════════════════════════════════════════════
   INLINE CARD
   ══════════════════════════════════════════════════════════════ */
function InlineCard({
    ad,
    onPlay,
    muted,
    setMuted,
}: {
    ad: AdvertisementData;
    onPlay: () => void;
    muted: boolean;
    setMuted: (fn: (m: boolean) => boolean) => void;
}) {
    const prefersReducedMotion = useReducedMotion();
    const youtubeId = extractYouTubeId(ad.video_url ?? null);
    const hasVideo = !!youtubeId;
    const clickable = !!ad.link_url && !hasVideo;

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

    const mediaColumn = (
        <motion.div
            variants={childVariants}
            className={`relative overflow-hidden bg-black ${
                hasVideo
                    ? 'aspect-[9/16] md:aspect-auto md:min-h-[440px]'
                    : 'aspect-[16/9] md:aspect-auto md:h-full'
            }`}
        >
            {hasVideo ? (
                <>
                    <iframe
                        src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=${
                            muted ? 1 : 0
                        }&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3`}
                        title={ad.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        className="absolute inset-0 h-full w-full pointer-events-none"
                    />
                    <button
                        type="button"
                        aria-label={muted ? 'Unmute video' : 'Mute video'}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setMuted((m) => !m);
                        }}
                        className="absolute bottom-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
                    >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <span className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        <Play className="h-3 w-3" fill="currentColor" />
                        Video
                    </span>
                </>
            ) : ad.image ? (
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
        </motion.div>
    );

    const cardContent = (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            whileHover={
                prefersReducedMotion || hasVideo
                    ? undefined
                    : { y: -4, transition: { duration: 0.25 } }
            }
            className="group relative block overflow-hidden rounded-2xl border border-tolo-border bg-tolo-surface transition-shadow hover:border-tolo-green hover:shadow-xl"
        >
            <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
                {(hasVideo || ad.image) && mediaColumn}

                <div
                    className={`flex flex-col justify-center p-8 lg:p-10 ${
                        !hasVideo && !ad.image ? 'md:col-span-2' : ''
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

                    {ad.cta_text && ad.link_url && (
                        <motion.div variants={childVariants} className="mt-6">
                            <a
                                href={`/ad/${ad.id}/click`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-tolo-green px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-tolo-green-dark"
                            >
                                {ad.cta_text}
                                <span aria-hidden>→</span>
                            </a>
                        </motion.div>
                    )}
                </div>
            </div>

            <motion.div
                className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-tolo-green via-tolo-yellow to-tolo-green"
                initial={{ width: '0%' }}
                whileInView={{ width: '100%' }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
            />
        </motion.div>
    );

    return clickable ? (
        <a
            href={`/ad/${ad.id}/click`}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
        >
            {cardContent}
        </a>
    ) : (
        cardContent
    );
}