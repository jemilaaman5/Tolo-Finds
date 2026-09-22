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
    initial?: Partial<Omit<BlogFormValues, 'featured_image_file'>>;
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
    featuredImageUrl?: string | null;
}

const textareaClass =
    'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

/* ──────────────────────────────────────────────────────────
   Validation helpers
   ────────────────────────────────────────────────────────── */

const RULES = {
    title:        { min: 4,  max: 200, label: 'Title' },
    slug:         { min: 3,  max: 200, label: 'Slug' },
    excerpt:      { max: 500,          label: 'Excerpt' },
    content:      { min: 50, max: 50000, label: 'Content' },
    tag:          { min: 2,  max: 30,  label: 'Tag' },
    read_time:    { min: 0,  max: 600, label: 'Read time' },
    imageMaxMB:   4,
};

/**
 * Normalize a slug: lowercase, no spaces, only letters/numbers/dashes.
 */
function normalizeSlug(s: string): string {
    return s
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * Capitalize the first letter, preserve the rest.
 */
function capitalizeFirst(s: string): string {
    const t = s.trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/* ────────────────────────────────────────────────────────── */

export default function BlogForm({
    categories,
    initial,
    submitLabel,
    action,
    method,
    featuredImageUrl,
}: Props) {
    const { data, setData, post, processing, errors, transform } =
        useForm<BlogFormValues>({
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
    const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

    /* ── Client-side validation ── */
    const validate = (values: BlogFormValues, tags: string[]): Record<string, string> => {
        const errs: Record<string, string> = {};

        // Title
        const title = values.title.trim();
        if (!title) {
            errs.title = 'Title is required.';
        } else if (title.length < RULES.title.min) {
            errs.title = `Title must be at least ${RULES.title.min} characters.`;
        } else if (title.length > RULES.title.max) {
            errs.title = `Title cannot exceed ${RULES.title.max} characters.`;
        } else if (!/^[A-Z0-9]/.test(title)) {
            errs.title = 'Title must start with an uppercase letter or number.';
        }

        // Slug (optional in the form, but if provided it must be valid)
        if (values.slug && values.slug !== normalizeSlug(values.slug)) {
            errs.slug = 'Slug may only contain lowercase letters, numbers, and dashes.';
        }

        // Excerpt
        if (values.excerpt && values.excerpt.length > RULES.excerpt.max) {
            errs.excerpt = `Excerpt cannot exceed ${RULES.excerpt.max} characters.`;
        }

        // Content
        const content = values.content.trim();
        if (!content) {
            errs.content = 'Content is required.';
        } else if (content.length < RULES.content.min) {
            errs.content = `Content must be at least ${RULES.content.min} characters.`;
        } else if (content.length > RULES.content.max) {
            errs.content = `Content cannot exceed ${RULES.content.max} characters.`;
        }

        // Read time
        if (
            values.read_time < RULES.read_time.min ||
            values.read_time > RULES.read_time.max
        ) {
            errs.read_time = `Read time must be between ${RULES.read_time.min} and ${RULES.read_time.max} minutes.`;
        }

        // Publish date cannot be in the future
        if (values.published_at) {
            const ts = new Date(values.published_at).getTime();
            if (Number.isNaN(ts)) {
                errs.published_at = 'Publish date is invalid.';
            } else if (ts > Date.now() + 60_000) {
                errs.published_at = 'Publish date cannot be in the future.';
            }
        }

        // Tags — check each
        for (const t of tags) {
            if (t.length < RULES.tag.min) {
                errs.tags = `Tag "${t}" is too short (min ${RULES.tag.min}).`;
                break;
            }
            if (t.length > RULES.tag.max) {
                errs.tags = `Tag "${t}" is too long (max ${RULES.tag.max}).`;
                break;
            }
        }

        // Featured image
        const f = values.featured_image_file;
        if (f) {
            if (!f.type.startsWith('image/')) {
                errs.featured_image_file = 'File must be an image.';
            } else if (f.size > RULES.imageMaxMB * 1024 * 1024) {
                errs.featured_image_file = `Image must be smaller than ${RULES.imageMaxMB} MB.`;
            }
        }

        return errs;
    };

    /* ── Field handlers with normalization ── */

    const handleTitleChange = (v: string) => {
        setData('title', v);
    };

    const handleTitleBlur = () => {
        if (data.title) {
            setData('title', capitalizeFirst(data.title));
        }
    };

    const handleSlugChange = (v: string) => {
        setData('slug', v);
    };

    const handleSlugBlur = () => {
        if (data.slug) {
            setData('slug', normalizeSlug(data.slug));
        }
    };

    const handleReadTimeChange = (v: string) => {
        const n = v === '' ? 0 : Number(v);
        if (Number.isNaN(n)) return;
        setData('read_time', Math.max(0, Math.min(RULES.read_time.max, n)));
    };

    /* ── Submit ── */

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const errs = validate(data, data.tags);
        setLocalErrors(errs);

        if (Object.keys(errs).length > 0) {
            const first = Object.values(errs)[0];
            Swal.fire({
                icon: 'error',
                title: 'Please fix the errors',
                text: first,
                confirmButtonColor: '#dc2626',
            });
            return;
        }

        const hasFile = data.featured_image_file instanceof File;

        transform((payload) => {
            const out: Record<string, any> = { ...payload };

            if (!hasFile) {
                delete out.featured_image_file;
            }

            // Normalize on the way out too, in case the user typed and submitted fast
            if (out.slug) {
                out.slug = normalizeSlug(out.slug);
            }
            if (out.title) {
                out.title = out.title.trim();
            }

            if (method === 'put') {
                out._method = 'PUT';
            }

            return out;
        });

        const options = {
            forceFormData: true,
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

        post(action, options);
    };

    /* ── Tag helpers ── */

    const addTag = () => {
        const t = tagInput.trim();

        if (!t) return;

        if (t.length < RULES.tag.min || t.length > RULES.tag.max) {
            setLocalErrors((p) => ({
                ...p,
                tags: `Tag must be between ${RULES.tag.min} and ${RULES.tag.max} characters.`,
            }));
            return;
        }

        if (data.tags.includes(t)) {
            setLocalErrors((p) => ({ ...p, tags: 'That tag is already added.' }));
            return;
        }

        setData('tags', [...data.tags, t]);
        setTagInput('');
        setLocalErrors((p) => {
            const { tags, ...rest } = p;
            return rest;
        });
    };

    const removeTag = (tag: string) =>
        setData('tags', data.tags.filter((t) => t !== tag));

    /* ── Merged errors (local + server) ── */

    const err = (field: keyof BlogFormValues | 'tags') =>
        localErrors[field] ?? errors[field as keyof typeof errors];

    return (
        <form onSubmit={submit} className="space-y-6" encType="multipart/form-data" noValidate>
            <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-4 md:col-span-2">
                    <div>
                        <Label htmlFor="title">
                            Title <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(e) => handleTitleChange(e.target.value)}
                            onBlur={handleTitleBlur}
                            placeholder="Enter blog title"
                            maxLength={RULES.title.max}
                            aria-invalid={!!err('title')}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            {err('title') ? (
                                <p className="text-xs text-red-500">{err('title')}</p>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Minimum {RULES.title.min} characters. Start with a
                                    capital letter.
                                </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                                {data.title.length}/{RULES.title.max}
                            </span>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="slug">Slug</Label>
                        <Input
                            id="slug"
                            value={data.slug}
                            onChange={(e) => handleSlugChange(e.target.value)}
                            onBlur={handleSlugBlur}
                            placeholder="auto-generated from title"
                            maxLength={RULES.slug.max}
                            aria-invalid={!!err('slug')}
                        />
                        {err('slug') ? (
                            <p className="mt-1 text-xs text-red-500">{err('slug')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Only lowercase letters, numbers, and dashes. Auto-generated
                                if left blank.
                            </p>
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
                            maxLength={RULES.excerpt.max}
                            aria-invalid={!!err('excerpt')}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            {err('excerpt') ? (
                                <p className="text-xs text-red-500">{err('excerpt')}</p>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Max {RULES.excerpt.max} characters.
                                </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                                {data.excerpt.length}/{RULES.excerpt.max}
                            </span>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="content">
                            Content <span className="text-red-500">*</span>
                        </Label>
                        <textarea
                            id="content"
                            rows={14}
                            value={data.content}
                            onChange={(e) => setData('content', e.target.value)}
                            placeholder="Write the blog content..."
                            className={textareaClass}
                            aria-invalid={!!err('content')}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            {err('content') ? (
                                <p className="text-xs text-red-500">{err('content')}</p>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Minimum {RULES.content.min} characters.
                                </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                                {data.content.length} chars
                            </span>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <Label htmlFor="status">
                            Status <span className="text-red-500">*</span>
                        </Label>
                        <select
                            id="status"
                            value={data.status}
                            onChange={(e) =>
                                setData('status', e.target.value as BlogFormValues['status'])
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
                            value={data.published_at ? data.published_at.slice(0, 16) : ''}
                            onChange={(e) => setData('published_at', e.target.value)}
                            aria-invalid={!!err('published_at')}
                        />
                        {err('published_at') ? (
                            <p className="mt-1 text-xs text-red-500">{err('published_at')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Leave blank to auto-set when publishing.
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
                            <p className="mt-1 text-xs text-red-500">{errors.blog_category_id}</p>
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
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) =>
                                setData('featured_image_file', e.target.files?.[0] ?? null)
                            }
                            className="block w-full text-sm"
                        />
                        {err('featured_image_file') ? (
                            <p className="mt-1 text-xs text-red-500">
                                {err('featured_image_file')}
                            </p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                PNG, JPG, WEBP, or GIF. Max {RULES.imageMaxMB} MB.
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
                                        aria-label={`Remove tag ${tag}`}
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
                                maxLength={RULES.tag.max}
                            />
                            <Button type="button" variant="outline" onClick={addTag}>
                                Add
                            </Button>
                        </div>
                        {err('tags') ? (
                            <p className="mt-1 text-xs text-red-500">{err('tags')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Each tag: {RULES.tag.min}–{RULES.tag.max} characters.
                            </p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="read_time">Read time (minutes)</Label>
                        <Input
                            id="read_time"
                            type="number"
                            min={RULES.read_time.min}
                            max={RULES.read_time.max}
                            value={data.read_time}
                            onChange={(e) => handleReadTimeChange(e.target.value)}
                            aria-invalid={!!err('read_time')}
                        />
                        {err('read_time') ? (
                            <p className="mt-1 text-xs text-red-500">{err('read_time')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Leave 0 to auto-estimate.
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="is_featured"
                            type="checkbox"
                            checked={data.is_featured}
                            onChange={(e) => setData('is_featured', e.target.checked)}
                        />
                        <Label htmlFor="is_featured">Featured post</Label>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="allow_comments"
                            type="checkbox"
                            checked={data.allow_comments}
                            onChange={(e) => setData('allow_comments', e.target.checked)}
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