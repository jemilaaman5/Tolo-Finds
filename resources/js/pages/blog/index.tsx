import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import BlogCard from '@/components/blog-card';
import AdvertisementBanner from '@/components/advertisement-banner';
import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import type { BlogCategory, BlogItem, Paginated } from '@/types';

interface AdvertisementData {
    id: number;
    title: string;
    description: string;
    image: string | null;
    video_url?: string | null;
    link_url: string | null;
    cta_text: string | null;
}

interface Props {
    blogs: Paginated<BlogItem>;
    categories: BlogCategory[];
    activeCategory: string | null;
    search: string;
    topAd?: AdvertisementData | null;
}

export default function BlogIndex({
    blogs,
    categories,
    activeCategory,
    search,
    topAd,
}: Props) {
    return (
        <SiteLayout title="Blog">
            <PageHero
                eyebrow="Blog"
                title="Insights & Updates"
                description="Industry insights, tips for hiring local help, and company updates."
            />

            {topAd && (
                <section className="bg-tolo-bg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                        <AdvertisementBanner ad={topAd} />
                    </div>
                </section>
            )}

            <Section>
                {/* Filters bar */}
                <div className="mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <CategoryFilter
                        categories={categories}
                        activeCategory={activeCategory}
                    />
                    <SearchBox defaultValue={search} />
                </div>

                {/* Results */}
                {blogs.data.length === 0 ? (
                    <EmptyState />
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {blogs.data.map((blog) => (
                                <BlogCard key={blog.id} blog={blog} />
                            ))}
                        </div>

                        {blogs.last_page > 1 && (
                            <Pagination
                                links={blogs.links}
                                currentPage={blogs.current_page}
                                lastPage={blogs.last_page}
                            />
                        )}
                    </>
                )}
            </Section>
        </SiteLayout>
    );
}

/* ─── Category filter chips ─── */
function CategoryFilter({
    categories,
    activeCategory,
}: {
    categories: BlogCategory[];
    activeCategory: string | null;
}) {
    const baseChip =
        'inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-colors';

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Link
                href="/blog"
                className={`${baseChip} ${
                    !activeCategory
                        ? 'bg-tolo-green text-white border-tolo-green'
                        : 'bg-tolo-surface text-tolo-text border-tolo-border hover:border-tolo-green hover:text-tolo-green'
                }`}
            >
                All
            </Link>

            {categories.map((cat) => {
                const isActive = activeCategory === cat.slug;
                return (
                    <Link
                        key={cat.id}
                        href={`/blog?category=${cat.slug}`}
                        className={`${baseChip} ${
                            isActive
                                ? 'bg-tolo-green text-white border-tolo-green'
                                : 'bg-tolo-surface text-tolo-text border-tolo-border hover:border-tolo-green hover:text-tolo-green'
                        }`}
                    >
                        {cat.name}
                        <span
                            className={`text-xs ${
                                isActive ? 'text-white/80' : 'text-tolo-text-muted'
                            }`}
                        >
                            {cat.count}
                        </span>
                    </Link>
                );
            })}
        </div>
    );
}

/* ─── Search box ─── */
function SearchBox({ defaultValue }: { defaultValue: string }) {
    const [q, setQ] = useState(defaultValue);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/blog',
            { q: q.trim() },
            { preserveState: true, preserveScroll: true }
        );
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 bg-tolo-surface border border-tolo-border rounded-xl p-1.5 max-w-sm w-full"
        >
            <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search articles..."
                className="flex-1 px-3 py-2 text-sm rounded-lg outline-none bg-transparent text-tolo-text placeholder-tolo-text-muted"
            />
            <button
                type="submit"
                className="bg-tolo-green hover:bg-tolo-green-dark text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
            >
                Search
            </button>
        </form>
    );
}

/* ─── Empty state ─── */
function EmptyState() {
    return (
        <div className="text-center py-16 bg-tolo-bg-soft border border-tolo-border rounded-2xl">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="font-bold text-lg text-tolo-text">No posts found</h3>
            <p className="mt-2 text-sm text-tolo-text-muted max-w-md mx-auto">
                Try clearing your filters or check back soon — we publish new articles regularly.
            </p>
            <Link
                href="/blog"
                className="inline-block mt-6 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
                View All Posts
            </Link>
        </div>
    );
}

/* ─── Pagination ─── */
function Pagination({
    links,
    currentPage,
    lastPage,
}: {
    links: { url: string | null; label: string; active: boolean }[];
    currentPage: number;
    lastPage: number;
}) {
    return (
        <nav className="mt-12 flex items-center justify-center gap-1 flex-wrap">
            {links.map((link, i) => {
                if (!link.url) {
                    return (
                        <span
                            key={i}
                            className="px-4 py-2 text-sm rounded-lg text-tolo-text-muted cursor-not-allowed"
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                if (link.active) {
                    return (
                        <span
                            key={i}
                            className="px-4 py-2 text-sm rounded-lg bg-tolo-green text-white font-semibold"
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <Link
                        key={i}
                        href={link.url}
                        className="px-4 py-2 text-sm rounded-lg text-tolo-text hover:bg-tolo-green-light hover:text-tolo-green transition-colors"
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </nav>
    );
}