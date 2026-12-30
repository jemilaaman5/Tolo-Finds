import SiteLayout from '@/layouts/site-layout';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';

// Play Store URL for the TOLO Finds app.
const PLAY_STORE_URL =
    'https://play.google.com/store/apps/details?id=com.tolofinds.app&hl=en';

// Basic category info used for the page header and breadcrumbs.
interface CategoryInfo {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
}

// Props injected into the ServiceShow page.
// Note: `services` is intentionally kept in the type so existing
// controllers/routes don't break, but it is no longer rendered.
interface Props {
    category: CategoryInfo;
    services?: unknown[];
}

/**
 * ServiceShow
 * Displays a category hero with breadcrumbs and CTAs that redirect
 * users to the TOLO Finds mobile app on the Play Store.
 * Service listings are not shown here — all interaction happens in the app.
 */
export default function ServiceShow({ category }: Props) {
    return (
        <SiteLayout title={category.name}>
            {/* ─── Category Hero ─── */}
            <section className="relative overflow-hidden bg-tolo-green">
                {/* Solid Tolo Green Gradient Background */}
                <div
                    className="absolute inset-0 bg-gradient-to-br from-tolo-green-dark via-tolo-green to-tolo-green-light opacity-100"
                    aria-hidden="true"
                />

                {/* Subtle dark overlay to ensure text readability */}
                <div
                    className="absolute inset-0 bg-black/10"
                    aria-hidden="true"
                />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
                    {/* Breadcrumb navigation */}
                    <nav className="flex items-center gap-2 text-sm text-white/80 mb-5 flex-wrap">
                        <Link href="/" className="hover:text-white transition-colors">Home</Link>
                        <span>/</span>
                        <Link href="/services" className="hover:text-white transition-colors">Services</Link>
                        <span>/</span>
                        <span className="text-white font-medium">{category.name}</span>
                    </nav>

                    {/* Category badge */}
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-semibold text-white mb-5 shadow-sm">
                        Service Category
                    </span>

                    {/* Category title */}
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight max-w-4xl drop-shadow-md">
                        {category.name}
                    </h1>

                    {/* Optional category description */}
                    {category.description && (
                        <p className="mt-5 text-lg text-white/90 max-w-2xl leading-relaxed drop-shadow-sm">
                            {category.description}
                        </p>
                    )}

                    {/* Hero CTAs — primary action redirects to the mobile app */}
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a
                            href={PLAY_STORE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg"
                        >
                            <MessageCircle size={18} />
                            Open in App
                        </a>

                        <Link
                            href="/services"
                            className="inline-block border-2 border-white/70 text-white hover:bg-white hover:text-tolo-green font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Browse All Services
                        </Link>
                    </div>
                </div>
            </section>

            {/* ─── App Download Banner ─── */}
            {/* Explains that booking and messaging happen inside the app,
                with a single primary CTA to the Play Store. */}
            <Section>
                <div className="rounded-2xl bg-gradient-to-br from-tolo-green to-tolo-green-dark p-8 sm:p-12 text-center text-white shadow-lg">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                        <MessageCircle size={28} />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold">
                        Contact providers in the app
                    </h2>
                    <p className="mt-3 text-white/85 max-w-xl mx-auto">
                        Messaging, booking, and secure payments happen inside the TOLO Finds
                        app. Download it on the Play Store to get started.
                    </p>
                    <a
                        href={PLAY_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-tolo-green transition hover:bg-tolo-yellow hover:text-white"
                    >
                        <MessageCircle size={18} />
                        Get it on Play Store
                    </a>
                </div>
            </Section>
        </SiteLayout>
    );
}