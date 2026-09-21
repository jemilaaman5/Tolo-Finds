import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import BlogForm from './partials/BlogForm';

interface AdminBlog {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    featured_image_url: string | null;
    blog_category_id: number | null;
    tags: string[];
    read_time: number;
    is_featured: boolean;
    allow_comments: boolean;
    status: 'draft' | 'published' | 'archived';
    published_at: string | null;
}

interface Props {
    blog: AdminBlog;
    categories: { id: number; name: string }[];
}

export default function BlogEdit({ blog, categories }: Props) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Blog Management', href: '/blog-management' },
                { title: 'Edit', href: `/blog-management/${blog.id}/edit` },
            ]}
        >
            <Head title={`Edit: ${blog.title}`} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Edit Blog Post</h1>
                    <p className="text-sm text-muted-foreground">
                        Update the details below and click Save changes.
                    </p>
                </div>

                <BlogForm
                    key={`edit-blog-${blog.id}`}
                    categories={categories}
                    initial={{
                        title: blog.title ?? '',
                        slug: blog.slug ?? '',
                        excerpt: blog.excerpt ?? '',
                        content: blog.content ?? '',
                        blog_category_id: blog.blog_category_id ?? '',
                        tags: Array.isArray(blog.tags) ? blog.tags : [],
                        read_time: blog.read_time ?? 0,
                        is_featured: Boolean(blog.is_featured),
                        allow_comments: Boolean(blog.allow_comments),
                        status: blog.status ?? 'draft',
                        published_at: blog.published_at ?? '',
                    }}
                    featuredImageUrl={blog.featured_image_url}
                    submitLabel="Save changes"
                    action={`/blog-management/${blog.id}`}
                    method="put"
                />
            </div>
        </AppLayout>
    );
}