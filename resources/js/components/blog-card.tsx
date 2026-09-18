import { Link } from '@inertiajs/react';
import { useState } from 'react';
import type { BlogItem } from '@/types';

interface Props {
  blog: BlogItem;
}

export default function BlogCard({ blog }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = blog.featured_image && !imgFailed;

  return (
    <article className="group bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden hover:border-tolo-green hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col">
      <Link href={`/blog/${blog.slug}`} className="block">
        <div className="aspect-[16/10] overflow-hidden bg-tolo-bg-soft">
          {showImage ? (
            <img
              src={blog.featured_image!}
              alt={blog.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-tolo-green-light to-tolo-surface">
              <span className="text-4xl font-extrabold text-tolo-green">
                {blog.title.charAt(0)}
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="p-6 flex-1 flex flex-col">
        <div className="flex items-center gap-3 text-xs text-tolo-text-muted mb-3 flex-wrap">
          {blog.category && (
            <span className="px-2 py-0.5 rounded-full bg-tolo-green-light text-tolo-green font-semibold">
              {blog.category}
            </span>
          )}
          {blog.date && (
            <span>
              {new Date(blog.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          )}
          <span>· {blog.read_time} min read</span>
        </div>

        <Link href={`/blog/${blog.slug}`}>
          <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green transition-colors leading-snug">
            {blog.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2 flex-1">
          {blog.excerpt}
        </p>

        <Link
          href={`/blog/${blog.slug}`}
          className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-tolo-green hover:text-tolo-green-dark transition-colors"
        >
          Read more →
        </Link>
      </div>
    </article>
  );
}