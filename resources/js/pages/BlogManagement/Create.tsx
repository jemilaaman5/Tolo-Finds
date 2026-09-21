import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import BlogForm from './partials/BlogForm';

interface Props {
    categories: { id: number; name: string }[];
}

export default function BlogCreate({ categories }: Props) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Blog Management', href: '/blog-management' },
                { title: 'Create', href: '/blog-management/create' },
            ]}
        >
            <Head title="Create Blog" />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Create Blog Post</h1>
                    <p className="text-sm text-muted-foreground">
                        Fill in the details below and click Create blog post.
                    </p>
                </div>

                <BlogForm
                    key="create-blog"
                    categories={categories}
                    submitLabel="Create blog post"
                    action="/blog-management"
                    method="post"
                />
            </div>
        </AppLayout>
    );
}