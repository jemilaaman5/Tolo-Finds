import SiteLayout from '@/layouts/site-layout';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, Newspaper, Pin, ArrowRight } from 'lucide-react';
import { fadeUp, staggerContainer, viewportOnce } from '@/lib/motion';

interface NewsItem {
    id: number;
    title: string;
    category: string | null;
    short_description: string | null;
    priority: string;
    banner_url: string | null;
    pin_to_home: boolean;
    published_at: string | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Category {
    slug: string;
    name: string;
    count: number;
}

interface Props {
    posts: Paginated<NewsItem>;
    categories: Category[];
    activeCategory: string | null;
    search: string;
}

export default function NewsIndex({ posts, categories, activeCategory, search }: Props) {
    const reduce = useReducedMotion();
    const [q, setQ] = useState(search ?? '');

    const applyFilters = (params: Record<string, string | undefined>) => {
        router.get(
            '/news',
            {
                category: activeCategory ?? undefined,
                q: q || undefined,
                ...params,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters({ q: q || undefined });
    };

    return (
        <SiteLayout>
            <Head title="TOLO News" />

            {/* Hero / header */}
            <section className="bg-gradient-to-br from-tolo-green to-tolo-green-dark text-white py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={reduce ? false : 'hidden'}
                        animate={reduce ? undefined : 'visible'}
                        variants={fadeUp}
                        className="max-w-2xl"
                    >
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/30 text-xs font-semibold mb-4">
                            <Newspaper size={12} />
                            TOLO News
                        </span>
                        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                            Announcements, promos & updates
                        </h1>
                        <p className="mt-4 text-lg text-white/85 leading-relaxed">
                            Everything happening on TOLO Finds — new services, features, and community stories.
                        </p>
                    </motion.div>

                    {/* Search */}
                    <form onSubmit={submit} className="mt-8 flex gap-3 max-w-xl">
                        <div className="relative flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
                            <input
                                type="text"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Search news…"
                                className="w-full rounded-xl border border-white/25 bg-white/10 backdrop-blur-sm pl-10 pr-3 py-3 text-white placeholder:text-white/60 outline-none focus:border-white/60 focus:ring-2 focus:ring-white/20"
                            />
                        </div>
                        <button
                            type="submit"
                            className="bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            Search
                        </button>
                    </form>
                </div>
            </section>

            {/* Body */}
            <section className="py-12 lg:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Category pills */}
                    {categories.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-8">
                            <Link
                                href="/news"
                                className={`inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                                    !activeCategory
                                        ? 'border-tolo-green bg-tolo-green text-white'
                                        : 'border-tolo-border bg-tolo-surface text-tolo-text hover:border-tolo-green hover:text-tolo-green'
                                }`}
                            >
                                All
                            </Link>
                            {categories.map((c) => {
                                const active = activeCategory === c.name;
                                return (
                                    <button
                                        key={c.slug}
                                        type="button"
                                        onClick={() => applyFilters({ category: c.name })}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                                            active
                                                ? 'border-tolo-green bg-tolo-green text-white'
                                                : 'border-tolo-border bg-tolo-surface text-tolo-text hover:border-tolo-green hover:text-tolo-green'
                                        }`}
                                    >
                                        {c.name}
                                        <span
                                            className={`rounded-full px-1.5 text-[10px] ${
                                                active ? 'bg-white/25' : 'bg-tolo-bg-soft'
                                            }`}
                                        >
                                            {c.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* Grid */}
                    {posts.data.length === 0 ? (
                        <div className="text-center py-20">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tolo-green-light">
                                <Newspaper size={28} className="text-tolo-green" />
                            </div>
                            <p className="mt-4 text-lg font-semibold text-tolo-text">No news yet</p>
                            <p className="mt-1 text-sm text-tolo-text-muted">
                                Check back soon for updates.
                            </p>
                        </div>
                    ) : (
                        <motion.div
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                            initial={reduce ? false : 'hidden'}
                            animate={reduce ? undefined : 'visible'}
                            variants={staggerContainer}
                        >
                            {posts.data.map((post) => (
                                <motion.article
                                    key={post.id}
                                    variants={fadeUp}
                                    whileHover={{ y: -6, transition: { duration: 0.25 } }}
                                    className="group relative bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg transition-all flex flex-col"
                                >
                                    {post.pin_to_home && (
                                        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-tolo-yellow px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-md">
                                            <Pin size={10} /> Pinned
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
                                            Read more <ArrowRight size={14} />
                                        </Link>
                                    </div>
                                </motion.article>
                            ))}
                        </motion.div>
                    )}

                    {/* Pagination */}
                    {posts.last_page > 1 && (
                        <div className="mt-10 flex flex-wrap justify-center gap-1">
                            {posts.links.map((link, i) => {
                                const label = link.label
                                    .replace('&laquo;', '«')
                                    .replace('&raquo;', '»')
                                    .replace('&hellip;', '…');
                                if (!link.url) {
                                    return (
                                        <span
                                            key={i}
                                            className="cursor-not-allowed rounded-lg border border-tolo-border px-3 py-1.5 text-sm opacity-50"
                                            dangerouslySetInnerHTML={{ __html: label }}
                                        />
                                    );
                                }
                                return (
                                    <Link
                                        key={i}
                                        href={link.url}
                                        preserveScroll
                                        className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                                            link.active
                                                ? 'border-tolo-green bg-tolo-green text-white'
                                                : 'border-tolo-border hover:bg-tolo-green-light hover:text-tolo-green'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: label }}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>
        </SiteLayout>
    );
}