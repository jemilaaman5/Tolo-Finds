import React from 'react';
import { useForm } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { Save, Upload, BookOpen } from 'lucide-react';

interface BlogValues {
    title: string;
    category: string;
    short_description: string;
    content: string;
    cover_file: File | null;
    gallery_files: File[];
    tags: string[];
    visibility: string;
    allow_comments: boolean;
    allow_likes: boolean;
    allow_sharing: boolean;
    status: string;
    published_at: string;
}

interface Props {
    initial?: Partial<BlogValues>;
    categories: { id: string; name: string; slug: string }[];
    statuses: string[];
    visibilities: string[];
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
    existingCoverUrl?: string | null;
}

const inputCls =
    'w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/30';

export default function BlogForm({
    initial, categories, statuses, visibilities,
    submitLabel, action, method, existingCoverUrl,
}: Props) {
    const { data, setData, post, processing, errors, transform } = useForm<BlogValues>({
        title: initial?.title ?? '',
        category: initial?.category ?? '',
        short_description: initial?.short_description ?? '',
        content: initial?.content ?? '',
        cover_file: null,
        gallery_files: [],
        tags: initial?.tags ?? [],
        visibility: initial?.visibility ?? 'everyone',
        allow_comments: initial?.allow_comments ?? true,
        allow_likes: initial?.allow_likes ?? true,
        allow_sharing: initial?.allow_sharing ?? true,
        status: initial?.status ?? 'draft',
        published_at: initial?.published_at ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        transform((payload) => {
            const out: Record<string, any> = {
                ...payload,
                allow_comments: payload.allow_comments ? '1' : '0',
                allow_likes: payload.allow_likes ? '1' : '0',
                allow_sharing: payload.allow_sharing ? '1' : '0',
            };
            if (!(payload.cover_file instanceof File)) delete out.cover_file;
            if (!payload.gallery_files?.length) delete out.gallery_files;
            if (method === 'put') out._method = 'PUT';
            return out;
        });

        post(action, {
            forceFormData: true,
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: method === 'post' ? 'Blog created!' : 'Blog updated!',
                    timer: 1500,
                    showConfirmButton: false,
                });
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                Swal.fire({ icon: 'error', title: 'Check the form', text: first as string });
            },
        });
    };

    const addTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const value = (e.target as HTMLInputElement).value.trim();
            if (value && !data.tags.includes(value)) {
                setData('tags', [...data.tags, value]);
                (e.target as HTMLInputElement).value = '';
            }
        }
    };

    const removeTag = (tag: string) => {
        setData('tags', data.tags.filter((t) => t !== tag));
    };

    return (
        <form onSubmit={submit} className="space-y-6" encType="multipart/form-data">
            <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-4 md:col-span-2">
                    <div>
                        <label className="mb-1 block text-sm font-medium">Title *</label>
                        <input className={inputCls} value={data.title} onChange={(e) => setData('title', e.target.value)} maxLength={255} />
                        {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Category</label>
                        <input
                            className={inputCls}
                            value={data.category}
                            onChange={(e) => setData('category', e.target.value)}
                            placeholder="e.g. Technology, Business"
                            maxLength={80}
                            list="categories"
                        />
                        <datalist id="categories">
                            {categories.map((c) => <option key={c.id} value={c.name} />)}
                        </datalist>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Pick a suggestion or type a new category.
                        </p>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Short description</label>
                        <textarea className={inputCls} rows={2} maxLength={1000} value={data.short_description} onChange={(e) => setData('short_description', e.target.value)} />
                        {errors.short_description && <p className="mt-1 text-xs text-red-500">{errors.short_description}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Content *</label>
                        <textarea className={inputCls} rows={12} value={data.content} onChange={(e) => setData('content', e.target.value)} />
                        {errors.content && <p className="mt-1 text-xs text-red-500">{errors.content}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Tags</label>
                        <input className={inputCls} placeholder="Type and press Enter…" onKeyDown={addTag} />
                        {data.tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                                {data.tags.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => removeTag(t)}
                                        className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs hover:bg-muted/70"
                                    >
                                        {t} ×
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium">Status *</label>
                        <select className={inputCls} value={data.status} onChange={(e) => setData('status', e.target.value)}>
                            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Published at</label>
                        <input type="datetime-local" className={inputCls} value={data.published_at} onChange={(e) => setData('published_at', e.target.value)} />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Visibility</label>
                        <select className={inputCls} value={data.visibility} onChange={(e) => setData('visibility', e.target.value)}>
                            {visibilities.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={data.allow_comments} onChange={(e) => setData('allow_comments', e.target.checked)} />
                            Allow comments
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={data.allow_likes} onChange={(e) => setData('allow_likes', e.target.checked)} />
                            Allow likes
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={data.allow_sharing} onChange={(e) => setData('allow_sharing', e.target.checked)} />
                            Allow sharing
                        </label>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Cover image</label>
                        {existingCoverUrl && (
                            <img src={existingCoverUrl} alt="" className="mb-2 h-32 w-full rounded-md object-cover" />
                        )}
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-sm hover:border-green-400">
                            <Upload size={16} />
                            {data.cover_file ? data.cover_file.name : 'Choose cover image'}
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => setData('cover_file', e.target.files?.[0] ?? null)}
                            />
                        </label>
                        {errors.cover_file && <p className="mt-1 text-xs text-red-500">{errors.cover_file}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Gallery images</label>
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-sm hover:border-green-400">
                            <Upload size={16} />
                            {data.gallery_files.length ? `${data.gallery_files.length} files` : 'Choose images'}
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => setData('gallery_files', Array.from(e.target.files ?? []))}
                            />
                        </label>
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" className="rounded-lg border px-4 py-2 text-sm font-semibold" onClick={() => history.back()}>
                    Cancel
                </button>
                <button type="submit" disabled={processing} className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">
                    <Save size={16} />
                    {processing ? 'Saving…' : submitLabel}
                </button>
            </div>
        </form>
    );
}