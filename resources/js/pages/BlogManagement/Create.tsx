import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import BlogForm from './partials/BlogForm';

interface Props {
    categories: { id: string; name: string; slug: string }[];
    statuses: string[];
    visibilities: string[];
}

export default function BlogCreate({ categories, statuses, visibilities }: Props) {
    return (
        <AppLayout>
            <Head title="New Blog Post" />
            <div className="mx-auto max-w-5xl p-4 md:p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">New Blog Post</h1>
                    <p className="text-sm text-muted-foreground">Write a new article for the blog.</p>
                </div>
                <BlogForm
                    categories={categories}
                    statuses={statuses}
                    visibilities={visibilities}
                    submitLabel="Create blog"
                    action="/blog-management"
                    method="post"
                />
            </div>
        </AppLayout>
    );
}