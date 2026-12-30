import SiteLayout from '@/layouts/site-layout';
import { Head, Link } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, Tag, ArrowLeft, ArrowRight, Pin } from 'lucide-react';
import { fadeUp, viewportOnce } from '@/lib/motion';

interface NewsPost {
    id: number;
    title: string;
    slug: string;
    category: string | null;
    short_description: string | null;
    content: string;
    banner_url: string | null;
    gallery: string[];
    video_url: string | null;
    priority: string;
    pin_to_home: boolean;
    published_at: string | null;
    author_name: string;
}

interface RelatedPost {
    id: number;
    title: string;
    slug: string;
    category: string | null;
    short_description: string | null;
    banner_url: string | null;
    published_at: string | null;
}

interface Props {
    post: NewsPost;
    related: RelatedPost[];
}

export default function NewsShow({ post, related }: Props) {
    const reduce = useReducedMotion();

    const fmtDate = (v: string | null) =>
        v
            ? new Date(v).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
              })
            : '';

    return (
        <SiteLayout>
            <Head title={post.title} />

            {/* Hero banner */}
            {post.banner_url && (
                <div className="relative h-[40vh] min-h-[300px] max-h-[520px] w-full overflow-hidden bg-tolo-bg-soft">
                    <img
                        src={post.banner_url}
                        alt={post.title}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

                    <div className="absolute bottom-0 left-0 right-0">
                        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
                            <Link
                                href="/news"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white mb-4"
                            >
                                <ArrowLeft size={14} /> Back to TOLO News
                            </Link>
                            {post.category && (
                                <div className="mb-3">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-white uppercase tracking-wide">
                                        <Tag size={10} /> {post.category}
                                    </span>
                                </div>
                            )}
                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white drop-shadow-lg">
                                {post.title}
                            </h1>
                        </div>
                    </div>
                </div>
            )}

            {/* Content */}
            <article className="py-12 lg:py-16">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    {!post.banner_url && (
                        <div className="mb-6">
                            <Link
                                href="/news"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-tolo-green hover:text-tolo-green-dark mb-4"
                            >
                                <ArrowLeft size={14} /> Back to TOLO News
                            </Link>
                            {post.category && (
                                <div className="mb-3">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-tolo-green-light px-3 py-1 text-xs font-semibold text-tolo-green uppercase tracking-wide">
                                        <Tag size={10} /> {post.category}
                                    </span>
                                </div>
                            )}
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-tolo-text">
                                {post.title}
                            </h1>
                        </div>
                    )}

                    {/* Meta */}
                    <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 border-b border-tolo-border text-sm text-tolo-text-muted">
                        {post.published_at && (
                            <span className="inline-flex items-center gap-1.5">
                                <Calendar size={14} /> {fmtDate(post.published_at)}
                            </span>
                        )}
                        {post.author_name && <span>By {post.author_name}</span>}
                        {post.pin_to_home && (
                            <span className="inline-flex items-center gap-1.5 text-tolo-yellow font-semibold">
                                <Pin size={14} /> Pinned
                            </span>
                        )}
                    </div>

                    {/* Lead */}
                    {post.short_description && (
                        <p className="text-lg text-tolo-text-muted leading-relaxed mb-6 font-medium">
                            {post.short_description}
                        </p>
                    )}

                    {/* Body */}
                    <motion.div
                        className="prose prose-lg max-w-none text-tolo-text
                            prose-headings:font-bold prose-headings:text-tolo-text
                            prose-p:text-tolo-text-muted prose-p:leading-relaxed
                            prose-a:text-tolo-green prose-a:no-underline hover:prose-a:underline
                            prose-strong:text-tolo-text
                            prose-img:rounded-xl prose-img:my-6"
                        initial={reduce ? false : 'hidden'}
                        whileInView={reduce ? undefined : 'visible'}
                        viewport={viewportOnce}
                        variants={fadeUp}
                        dangerouslySetInnerHTML={{ __html: post.content }}
                    />

                    {/* Gallery */}
                    {post.gallery.length > 0 && (
                        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {post.gallery.map((url, i) => (
                                <a
                                    key={i}
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block overflow-hidden rounded-xl border border-tolo-border hover:border-tolo-green transition"
                                >
                                    <img
                                        src={url}
                                        alt={`${post.title} — image ${i + 1}`}
                                        loading="lazy"
                                        className="w-full h-40 object-cover hover:scale-105 transition-transform duration-300"
                                    />
                                </a>
                            ))}
                        </div>
                    )}

                    {/* Video */}
                    {post.video_url && (
                        <div className="mt-10 aspect-video overflow-hidden rounded-xl border border-tolo-border">
                            <video src={post.video_url} controls className="w-full h-full" />
                        </div>
                    )}
                </div>
            </article>

            {/* Related */}
            {related.length > 0 && (
                <section className="py-12 lg:py-16 bg-tolo-green-light border-t border-tolo-border">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <h2 className="text-2xl font-bold text-tolo-text mb-8">
                            More from TOLO News
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {related.map((r) => (
                                <Link
                                    key={r.id}
                                    href={`/news/${r.slug}`}
                                    className="group bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg transition-all flex flex-col"
                                >
                                    <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft">
                                        {r.banner_url ? (
                                            <img
                                                src={r.banner_url}
                                                alt={r.title}
                                                loading="lazy"
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
                                                <span className="text-3xl font-extrabold text-tolo-green">
                                                    {r.title.charAt(0)}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col">
                                        {r.category && (
                                            <div className="text-xs font-semibold text-tolo-green uppercase tracking-wide mb-2">
                                                {r.category}
                                            </div>
                                        )}
                                        <h3 className="font-bold text-tolo-text group-hover:text-tolo-green transition-colors line-clamp-2">
                                            {r.title}
                                        </h3>
                                        {r.short_description && (
                                            <p className="mt-2 text-sm text-tolo-text-muted line-clamp-2 flex-1">
                                                {r.short_description}
                                            </p>
                                        )}
                                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tolo-green">
                                            Read more <ArrowRight size={14} />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </SiteLayout>
    );
}