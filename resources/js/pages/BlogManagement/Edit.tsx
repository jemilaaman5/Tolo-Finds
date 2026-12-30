import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import BlogForm from './partials/BlogForm';

interface Blog {
    id: number;
    title: string;
    category: string | null;
    short_description: string | null;
    content: string;
    cover_url: string | null;
    tags: string[];
    visibility: string;
    allow_comments: boolean;
    allow_likes: boolean;
    allow_sharing: boolean;
    status: string;
    published_at: string | null;
}

interface Props {
    blog: Blog;
    categories: { id: string; name: string; slug: string }[];
    statuses: string[];
    visibilities: string[];
}

export default function BlogEdit({ blog, categories, statuses, visibilities }: Props) {
    return (
        <AppLayout>
            <Head title={`Edit: ${blog.title}`} />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">Edit Blog Post</h1>
                    <p className="text-sm text-muted-foreground">
                        Status: <span className="font-medium">{blog.status}</span>
                    </p>
                </div>
                <BlogForm
                    initial={{
                        title: blog.title,
                        category: blog.category ?? '',
                        short_description: blog.short_description ?? '',
                        content: blog.content ?? '',
                        tags: blog.tags ?? [],
                        visibility: blog.visibility,
                        allow_comments: blog.allow_comments,
                        allow_likes: blog.allow_likes,
                        allow_sharing: blog.allow_sharing,
                        status: blog.status,
                        published_at: blog.published_at ? blog.published_at.slice(0, 16) : '',
                    }}
                    categories={categories}
                    statuses={statuses}
                    visibilities={visibilities}
                    submitLabel="Save changes"
                    action={`/blog-management/${blog.id}`}
                    method="put"
                    existingCoverUrl={blog.cover_url}
                />
            </div>
        </AppLayout>
    );
}