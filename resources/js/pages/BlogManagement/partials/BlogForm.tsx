import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import Swal from 'sweetalert2';

interface Category {
    id: number;
    name: string;
}

interface BlogFormValues {
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    blog_category_id: number | '';
    tags: string[];
    read_time: number;
    is_featured: boolean;
    allow_comments: boolean;
    status: 'draft' | 'published' | 'archived';
    published_at: string;
    featured_image_file: File | null;
}

interface Props {
    categories: Category[];
    initial?: Partial<BlogFormValues>;
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
    featuredImageUrl?: string | null;
}

const textareaClass =
    'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export default function BlogForm({
    categories,
    initial,
    submitLabel,
    action,
    method,
    featuredImageUrl,
}: Props) {
    const { data, setData, post, put, processing, errors } = useForm<BlogFormValues>({
        title: initial?.title ?? '',
        slug: initial?.slug ?? '',
        excerpt: initial?.excerpt ?? '',
        content: initial?.content ?? '',
        blog_category_id: initial?.blog_category_id ?? '',
        tags: initial?.tags ?? [],
        read_time: initial?.read_time ?? 0,
        is_featured: initial?.is_featured ?? false,
        allow_comments: initial?.allow_comments ?? true,
        status: initial?.status ?? 'draft',
        published_at: initial?.published_at ?? '',
        featured_image_file: null,
    });

    const [tagInput, setTagInput] = useState('');

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const hasFile = data.featured_image_file instanceof File;

        const options = {
            ...(hasFile ? { forceFormData: true } : {}),
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: method === 'post' ? 'Blog created!' : 'Blog updated!',
                    text:
                        method === 'post'
                            ? 'Your new blog post has been saved.'
                            : 'Your changes have been saved.',
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#16a34a',
                    timer: 2500,
                    timerProgressBar: true,
                });
            },
            onError: (errs: Record<string, string>) => {
                const first = Object.values(errs)[0];
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'error',
                    title: 'Something went wrong',
                    text: first ?? 'Please check the form and try again.',
                    showConfirmButton: false,
                    timer: 3500,
                    timerProgressBar: true,
                });
            },
        };

        if (method === 'post') {
            post(action, options);
        } else {
            put(action, options);
        }
    };

    const addTag = () => {
        const t = tagInput.trim();
        if (!t || data.tags.includes(t)) return;
        setData('tags', [...data.tags, t]);
        setTagInput('');
    };

    const removeTag = (tag: string) =>
        setData('tags', data.tags.filter((t) => t !== tag));

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
                {/* Main column */}
                <div className="space-y-4 md:col-span-2">
                    <div>
                        <Label htmlFor="title">Title *</Label>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder="Enter blog title"
                        />
                        {errors.title && (
                            <p className="mt-1 text-xs text-red-500">{errors.title}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="slug">Slug</Label>
                        <Input
                            id="slug"
                            value={data.slug}
                            onChange={(e) => setData('slug', e.target.value)}
                            placeholder="auto-generated from title"
                        />
                        {errors.slug && (
                            <p className="mt-1 text-xs text-red-500">{errors.slug}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="excerpt">Excerpt</Label>
                        <textarea
                            id="excerpt"
                            rows={3}
                            value={data.excerpt}
                            onChange={(e) => setData('excerpt', e.target.value)}
                            placeholder="Short summary (auto-generated if blank)"
                            className={textareaClass}
                        />
                        {errors.excerpt && (
                            <p className="mt-1 text-xs text-red-500">{errors.excerpt}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="content">Content *</Label>
                        <textarea
                            id="content"
                            rows={14}
                            value={data.content}
                            onChange={(e) => setData('content', e.target.value)}
                            placeholder="Write the blog content..."
                            className={textareaClass}
                        />
                        {errors.content && (
                            <p className="mt-1 text-xs text-red-500">{errors.content}</p>
                        )}
                    </div>
                </div>

                {/* Side column */}
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="status">Status *</Label>
                        <select
                            id="status"
                            value={data.status}
                            onChange={(e) =>
                                setData(
                                    'status',
                                    e.target.value as BlogFormValues['status'],
                                )
                            }
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        >
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="archived">Archived</option>
                        </select>
                        {errors.status && (
                            <p className="mt-1 text-xs text-red-500">{errors.status}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="published_at">Publish date</Label>
                        <Input
                            id="published_at"
                            type="datetime-local"
                            value={
                                data.published_at ? data.published_at.slice(0, 16) : ''
                            }
                            onChange={(e) => setData('published_at', e.target.value)}
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                            Leave blank to auto-set when publishing.
                        </p>
                        {errors.published_at && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.published_at}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="blog_category_id">Category</Label>
                        <select
                            id="blog_category_id"
                            value={data.blog_category_id}
                            onChange={(e) =>
                                setData(
                                    'blog_category_id',
                                    e.target.value ? Number(e.target.value) : '',
                                )
                            }
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        >
                            <option value="">— No category —</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        {errors.blog_category_id && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.blog_category_id}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label>Featured image</Label>
                        {featuredImageUrl && (
                            <img
                                src={featuredImageUrl}
                                alt="Current featured"
                                className="mb-2 h-32 w-full rounded-md object-cover"
                            />
                        )}
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                                setData(
                                    'featured_image_file',
                                    e.target.files?.[0] ?? null,
                                )
                            }
                            className="block w-full text-sm"
                        />
                        {errors.featured_image_file && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.featured_image_file}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label>Tags</Label>
                        <div className="mb-2 flex flex-wrap gap-1">
                            {data.tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs"
                                >
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => removeTag(tag)}
                                        className="hover:text-red-500"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Input
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addTag();
                                    }
                                }}
                                placeholder="Add tag and press Enter"
                            />
                            <Button type="button" variant="outline" onClick={addTag}>
                                Add
                            </Button>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="read_time">Read time (minutes)</Label>
                        <Input
                            id="read_time"
                            type="number"
                            min={0}
                            value={data.read_time}
                            onChange={(e) =>
                                setData('read_time', Number(e.target.value))
                            }
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                            Leave 0 to auto-estimate.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="is_featured"
                            type="checkbox"
                            checked={data.is_featured}
                            onChange={(e) =>
                                setData('is_featured', e.target.checked)
                            }
                        />
                        <Label htmlFor="is_featured">Featured post</Label>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="allow_comments"
                            type="checkbox"
                            checked={data.allow_comments}
                            onChange={(e) =>
                                setData('allow_comments', e.target.checked)
                            }
                        />
                        <Label htmlFor="allow_comments">Allow comments</Label>
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => history.back()}
                    disabled={processing}
                >
                    Cancel
                </Button>
                <Button type="submit" disabled={processing}>
                    {processing ? 'Saving…' : submitLabel}
                </Button>
            </div>
        </form>
    );
}