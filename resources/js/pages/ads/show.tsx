import SiteLayout from '@/layouts/site-layout';
import { Head, Link } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import {
    MapPin,
    Phone,
    MessageCircle,
    Mail,
    Calendar,
    Eye,
    Heart,
    Bookmark,
    Share2,
    Tag,
    Clock,
} from 'lucide-react';
import type { AdvertisementData } from '@/types';
import { fadeUp, staggerContainer, viewportOnce } from '@/lib/motion';

interface Props {
    ad: AdvertisementData;
    related: AdvertisementData[];
}

export default function AdShow({ ad, related }: Props) {
    const reduce = useReducedMotion();

    const youtubeEmbed = ad.youtube_id
        ? `https://www.youtube.com/embed/${ad.youtube_id}?autoplay=1&mute=1&loop=1&playlist=${ad.youtube_id}&controls=1&modestbranding=1&rel=0`
        : null;

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: ad.title ?? 'Advertisement',
                    url: shareUrl,
                });
            } catch {
                /* user cancelled */
            }
        } else {
            await navigator.clipboard.writeText(shareUrl);
            alert('Link copied!');
        }
    };

    return (
        <>
            <Head title={`${ad.title ?? 'Advertisement'} — TOLO Finds`} />

            <SiteLayout>
                {/* Breadcrumb */}
                <div className="bg-tolo-bg-soft border-b border-tolo-border">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 text-sm text-tolo-text-muted">
                        <Link href="/" className="hover:text-tolo-green transition-colors">
                            Home
                        </Link>
                        <span className="mx-2">/</span>
                        <Link href="/ads" className="hover:text-tolo-green transition-colors">
                            Ads
                        </Link>
                        <span className="mx-2">/</span>
                        <span className="text-tolo-text truncate">
                            {ad.title ?? 'Untitled'}
                        </span>
                    </div>
                </div>

                <section className="py-10 lg:py-14 bg-tolo-bg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
                            {/* ═══ LEFT ═══ */}
                            <motion.div
                                initial={reduce ? false : 'hidden'}
                                animate={reduce ? undefined : 'visible'}
                                variants={fadeUp}
                                className="space-y-6"
                            >
                                {/* Video / Cover */}
                                <div className="relative rounded-2xl overflow-hidden border border-tolo-border bg-black aspect-video shadow-lg">
                                    {youtubeEmbed ? (
                                        <iframe
                                            src={youtubeEmbed}
                                            title={ad.title ?? 'Advertisement'}
                                            className="w-full h-full"
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            allowFullScreen
                                        />
                                    ) : ad.cover_url ? (
                                        <img
                                            src={ad.cover_url}
                                            alt={ad.title ?? 'Advertisement'}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                            <span className="text-6xl font-extrabold text-tolo-green">
                                                {ad.title?.charAt(0) ?? '?'}
                                            </span>
                                        </div>
                                    )}

                                    {ad.is_featured && (
                                        <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-tolo-green text-white text-xs font-bold uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                            {ad.boost_tier === 'top_banner' ? 'Top Ad' : 'Featured'}
                                        </div>
                                    )}
                                </div>

                                {/* Gallery */}
                                {ad.gallery_urls && ad.gallery_urls.length > 0 && (
                                    <div className="grid grid-cols-4 gap-3">
                                        {ad.gallery_urls.slice(0, 8).map((url, i) => (
                                            <a
                                                key={i}
                                                href={url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="aspect-square rounded-xl overflow-hidden border border-tolo-border hover:border-tolo-green transition-colors"
                                            >
                                                <img
                                                    src={url}
                                                    alt={`${ad.title ?? 'Ad'} — image ${i + 1}`}
                                                    loading="lazy"
                                                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                                                />
                                            </a>
                                        ))}
                                    </div>
                                )}

                                {/* Description */}
                                <div className="bg-tolo-surface rounded-2xl border border-tolo-border p-6 lg:p-8">
                                    <h2 className="text-xl font-extrabold text-tolo-text mb-4">
                                        About this offer
                                    </h2>
                                    <div className="text-tolo-text-muted leading-relaxed whitespace-pre-line">
                                        {ad.description || 'No description provided.'}
                                    </div>

                                    {ad.tags && ad.tags.length > 0 && (
                                        <div className="mt-6 pt-6 border-t border-tolo-border">
                                            <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-tolo-text">
                                                <Tag className="w-4 h-4 text-tolo-green" />
                                                Tags
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {ad.tags.map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="px-3 py-1 rounded-full bg-tolo-green-light text-tolo-green text-xs font-semibold"
                                                    >
                                                        #{tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </motion.div>

                            {/* ═══ RIGHT — Sidebar ═══ */}
                            <motion.aside
                                initial={reduce ? false : 'hidden'}
                                animate={reduce ? undefined : 'visible'}
                                variants={fadeUp}
                                className="lg:sticky lg:top-24 h-fit space-y-5"
                            >
                                {/* Title + price */}
                                <div className="bg-tolo-surface rounded-2xl border border-tolo-border p-6">
                                    {ad.category && (
                                        <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light text-tolo-green text-xs font-semibold mb-3">
                                            {ad.category}
                                        </span>
                                    )}
                                    <h1 className="text-2xl font-extrabold text-tolo-text leading-tight">
                                        {ad.title ?? 'Untitled offer'}
                                    </h1>

                                    <div className="mt-4 flex items-baseline gap-3">
                                        <span className="text-2xl font-extrabold text-tolo-green">
                                            {ad.price_label}
                                        </span>
                                    </div>

                                    <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-tolo-text-muted">
                                        <div className="flex items-center gap-2">
                                            <Eye className="w-3.5 h-3.5 text-tolo-green" />
                                            {ad.view_count} views
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Heart className="w-3.5 h-3.5 text-tolo-green" />
                                            {ad.like_count} likes
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Bookmark className="w-3.5 h-3.5 text-tolo-green" />
                                            {ad.save_count} saves
                                        </div>
                                        {ad.created_at && (
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-tolo-green" />
                                                {new Date(ad.created_at).toLocaleDateString(
                                                    'en-US',
                                                    { month: 'short', day: 'numeric' }
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Contact */}
                                <div className="bg-tolo-surface rounded-2xl border border-tolo-border p-6">
                                    <h3 className="font-bold text-tolo-text mb-4">
                                        Contact the Advertiser
                                    </h3>

                                    {ad.contact_person && (
                                        <p className="text-sm text-tolo-text-muted mb-3">
                                            <strong className="text-tolo-text">
                                                {ad.contact_person}
                                            </strong>
                                        </p>
                                    )}

                                    <div className="space-y-2">
                                        {ad.phone && (
                                            <a
                                                href={`tel:${ad.phone}`}
                                                className="flex items-center gap-3 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-4 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-tolo-green/30"
                                            >
                                                <Phone className="w-4 h-4" />
                                                Call {ad.phone}
                                            </a>
                                        )}

                                        {ad.whatsapp && (
                                            <a
                                                href={`https://wa.me/${ad.whatsapp.replace(
                                                    /\D/g,
                                                    ''
                                                )}?text=${encodeURIComponent(
                                                    `Hi, I'm interested in "${
                                                        ad.title ?? 'your ad'
                                                    }" on TOLO Finds.`
                                                )}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 w-full bg-[#25D366] hover:bg-[#1ebd5a] text-white font-semibold px-4 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                                            >
                                                <MessageCircle className="w-4 h-4" />
                                                WhatsApp
                                            </a>
                                        )}

                                        {ad.email && (
                                            <a
                                                href={`mailto:${ad.email}?subject=${encodeURIComponent(
                                                    `Inquiry: ${ad.title ?? 'Advertisement'}`
                                                )}`}
                                                className="flex items-center gap-3 w-full border border-tolo-border hover:border-tolo-green text-tolo-text hover:text-tolo-green font-semibold px-4 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                            >
                                                <Mail className="w-4 h-4" />
                                                Email Advertiser
                                            </a>
                                        )}

                                        {/* 🔐 BOOK NOW → route through backend for auth check */}
                                        {ad.action_buttons?.includes('booking') && (
                                            <Link
                                                href={`/ads/${ad.id}/book`}
                                                className="flex items-center gap-3 w-full border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-4 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                            >
                                                <svg
                                                    className="w-4 h-4"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                    />
                                                </svg>
                                                Book Now
                                            </Link>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleShare}
                                            className="flex items-center gap-3 w-full border border-tolo-border hover:border-tolo-green text-tolo-text hover:text-tolo-green font-semibold px-4 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5"
                                        >
                                            <Share2 className="w-4 h-4" />
                                            Share
                                        </button>
                                    </div>
                                </div>

                                {/* Location */}
                                {ad.location_label && (
                                    <div className="bg-tolo-surface rounded-2xl border border-tolo-border p-6">
                                        <h3 className="font-bold text-tolo-text mb-3 flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-tolo-green" />
                                            Location
                                        </h3>
                                        <p className="text-sm text-tolo-text-muted">
                                            {ad.address && (
                                                <>
                                                    {ad.address}
                                                    <br />
                                                </>
                                            )}
                                            {ad.location_label}
                                        </p>

                                        {ad.latitude && ad.longitude && (
                                            <a
                                                href={`https://www.google.com/maps?q=${ad.latitude},${ad.longitude}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-tolo-green hover:text-tolo-green-dark"
                                            >
                                                Open in Google Maps →
                                            </a>
                                        )}
                                    </div>
                                )}

                                {/* Duration */}
                                {(ad.starts_at || ad.ends_at) && (
                                    <div className="bg-tolo-surface rounded-2xl border border-tolo-border p-6">
                                        <h3 className="font-bold text-tolo-text mb-3 flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-tolo-green" />
                                            Duration
                                        </h3>
                                        <div className="space-y-1 text-sm text-tolo-text-muted">
                                            {ad.starts_at && (
                                                <p>
                                                    Starts:{' '}
                                                    {new Date(ad.starts_at).toLocaleDateString()}
                                                </p>
                                            )}
                                            {ad.ends_at && (
                                                <p>
                                                    Ends:{' '}
                                                    {new Date(ad.ends_at).toLocaleDateString()}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </motion.aside>
                        </div>

                        {/* ═══ Related ═══ */}
                        {related.length > 0 && (
                            <motion.div
                                className="mt-16"
                                initial={reduce ? false : 'hidden'}
                                whileInView={reduce ? undefined : 'visible'}
                                viewport={viewportOnce}
                                variants={staggerContainer}
                            >
                                <motion.h2
                                    variants={fadeUp}
                                    className="text-2xl font-extrabold text-tolo-text mb-6"
                                >
                                    Related Offers
                                </motion.h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {related.map((r) => (
                                        <motion.div key={r.id} variants={fadeUp}>
                                            <Link
                                                href={`/ads/${r.id}`}
                                                className="group block bg-tolo-surface border border-tolo-border hover:border-tolo-green rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                                            >
                                                <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft">
                                                    {r.cover_url ? (
                                                        <img
                                                            src={r.cover_url}
                                                            alt={r.title ?? 'Advertisement'}
                                                            loading="lazy"
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                                            <span className="text-3xl font-extrabold text-tolo-green">
                                                                {r.title?.charAt(0) ?? '?'}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="p-4">
                                                    <h3 className="font-bold text-tolo-text group-hover:text-tolo-green transition-colors line-clamp-2">
                                                        {r.title ?? 'Untitled offer'}
                                                    </h3>
                                                    <p className="mt-2 text-sm font-bold text-tolo-green">
                                                        {r.price_label}
                                                    </p>
                                                </div>
                                            </Link>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </div>
                </section>
            </SiteLayout>
        </>
    );
}