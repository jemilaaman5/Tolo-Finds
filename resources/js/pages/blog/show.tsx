import SiteLayout from '@/layouts/site-layout';
import Section from '@/components/section';
import BlogCard from '@/components/blog-card';
import { Link } from '@inertiajs/react';
import type { BlogDetail, BlogItem } from '@/types';

interface Props {
  blog: BlogDetail;
  related: BlogItem[];
}

export default function BlogShow({ blog, related }: Props) {
  return (
    <SiteLayout title={blog.title}>
      {/* Hero */}
      <section className="relative overflow-hidden">
        {blog.featured_image ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${blog.featured_image}')` }}
            aria-hidden="true"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-tolo-green-light to-tolo-surface" aria-hidden="true" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-tolo-bg" aria-hidden="true" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <nav className="flex items-center gap-2 text-sm text-white/80 mb-5 flex-wrap">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
            {blog.category && (
              <>
                <span>/</span>
                <span className="text-white">{blog.category}</span>
              </>
            )}
          </nav>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            {blog.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/85">
            {blog.author && <span>By {blog.author.name}</span>}
            {blog.date && (
              <span>
                {new Date(blog.date).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            )}
            <span>{blog.read_time} min read</span>
            <span>{blog.views} views</span>
          </div>
        </div>
      </section>

      {/* Content */}
      <Section>
        <div className="max-w-3xl mx-auto">
          <article
            className="prose prose-lg max-w-none text-tolo-text leading-relaxed"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />

          {blog.tags.length > 0 && (
            <div className="mt-10 pt-6 border-t border-tolo-border flex flex-wrap gap-2">
              {blog.tags.map(tag => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs rounded-full bg-tolo-green-light text-tolo-green font-semibold"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* Related */}
      {related.length > 0 && (
        <Section>
          <h2 className="text-2xl font-extrabold text-tolo-text mb-6">
            Related Articles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map(b => (
              <BlogCard key={b.id} blog={b} />
            ))}
          </div>
        </Section>
      )}
    </SiteLayout>
  );
}