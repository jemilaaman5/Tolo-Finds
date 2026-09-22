import React from 'react';
import { useForm } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { Save, Upload, Youtube } from 'lucide-react';

interface AdValues {
    title: string;
    slug: string;
    description: string;
    image: string;
    image_file: File | null;
    video_url: string;
    link_url: string;
    cta_text: string;
    placement: string;
    target_audience: string;
    starts_at: string;
    ends_at: string;
    sort_order: number;
    is_active: boolean;
}

interface Props {
    initial?: Partial<AdValues>;
    placements: string[];
    audiences: string[];
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
    existingImageUrl?: string | null;
}

const inputCls =
    'w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/30';

export default function AdvertisementForm({
    initial,
    placements,
    audiences,
    submitLabel,
    action,
    method,
    existingImageUrl,
}: Props) {
    const { data, setData, post, processing, errors, transform } = useForm<AdValues>({
        title: initial?.title ?? '',
        slug: initial?.slug ?? '',
        description: initial?.description ?? '',
        image: initial?.image ?? '',
        image_file: null,
        video_url: initial?.video_url ?? '',
        link_url: initial?.link_url ?? '',
        cta_text: initial?.cta_text ?? '',
        placement: initial?.placement ?? placements[0] ?? 'home_top',
        target_audience: initial?.target_audience ?? 'all',
        starts_at: initial?.starts_at ?? '',
        ends_at: initial?.ends_at ?? '',
        sort_order: initial?.sort_order ?? 0,
        is_active: initial?.is_active ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const hasFile = data.image_file instanceof File;

        transform((payload) => {
            const out: Record<string, any> = { ...payload };
            if (!hasFile) delete out.image_file;
            if (method === 'put') out._method = 'PUT';
            return out;
        });

        post(action, {
            forceFormData: true,
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: method === 'post' ? 'Created!' : 'Updated!',
                    timer: 1500,
                    showConfirmButton: false,
                });
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                Swal.fire({ icon: 'error', title: 'Check the form', text: first });
            },
        });
    };

    return (
        <form onSubmit={submit} className="space-y-6" encType="multipart/form-data">
            <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-4 md:col-span-2">
                    <div>
                        <label className="block text-sm font-medium mb-1">Title *</label>
                        <input
                            className={inputCls}
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            maxLength={200}
                        />
                        {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Slug</label>
                        <input
                            className={inputCls}
                            value={data.slug}
                            onChange={(e) => setData('slug', e.target.value)}
                            placeholder="auto-generated from title"
                        />
                        {errors.slug && <p className="mt-1 text-xs text-red-500">{errors.slug}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea
                            className={inputCls}
                            rows={4}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            maxLength={2000}
                        />
                    </div>

                    <div>
                        <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                            <Youtube size={14} className="text-red-600" />
                            YouTube video URL
                        </label>
                        <input
                            type="url"
                            className={inputCls}
                            value={data.video_url}
                            onChange={(e) => setData('video_url', e.target.value)}
                            placeholder="https://www.youtube.com/watch?v=..."
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                            Accepts youtube.com/watch, youtu.be, /embed, and /shorts links.
                            If set, a ▶ play button appears over the banner image.
                        </p>
                        {errors.video_url && <p className="mt-1 text-xs text-red-500">{errors.video_url}</p>}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium mb-1">Link URL</label>
                            <input
                                type="url"
                                className={inputCls}
                                value={data.link_url}
                                onChange={(e) => setData('link_url', e.target.value)}
                                placeholder="https://example.com"
                            />
                            {errors.link_url && <p className="mt-1 text-xs text-red-500">{errors.link_url}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">CTA text</label>
                            <input
                                className={inputCls}
                                value={data.cta_text}
                                onChange={(e) => setData('cta_text', e.target.value)}
                                placeholder="Learn more"
                                maxLength={50}
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Placement *</label>
                        <select
                            className={inputCls}
                            value={data.placement}
                            onChange={(e) => setData('placement', e.target.value)}
                        >
                            {placements.map((p) => (
                                <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Audience *</label>
                        <select
                            className={inputCls}
                            value={data.target_audience}
                            onChange={(e) => setData('target_audience', e.target.value)}
                        >
                            {audiences.map((a) => (
                                <option key={a} value={a}>{a}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Starts at</label>
                        <input
                            type="date"
                            className={inputCls}
                            value={data.starts_at}
                            onChange={(e) => setData('starts_at', e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Ends at</label>
                        <input
                            type="date"
                            className={inputCls}
                            value={data.ends_at}
                            onChange={(e) => setData('ends_at', e.target.value)}
                        />
                        {errors.ends_at && <p className="mt-1 text-xs text-red-500">{errors.ends_at}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Sort order</label>
                        <input
                            type="number"
                            min={0}
                            className={inputCls}
                            value={data.sort_order}
                            onChange={(e) => setData('sort_order', Number(e.target.value))}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="is_active"
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                        />
                        <label htmlFor="is_active" className="text-sm">Active</label>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Banner image</label>
                        {existingImageUrl && (
                            <img src={existingImageUrl} alt="" className="mb-2 h-32 w-full rounded-md object-cover" />
                        )}
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-sm hover:border-green-400">
                            <Upload size={16} />
                            {data.image_file ? data.image_file.name : 'Choose image'}
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => setData('image_file', e.target.files?.[0] ?? null)}
                            />
                        </label>
                        {errors.image_file && <p className="mt-1 text-xs text-red-500">{errors.image_file}</p>}
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
                <button
                    type="button"
                    className="rounded-lg border px-4 py-2 text-sm font-semibold"
                    onClick={() => history.back()}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={processing}
                    className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                    <Save size={16} />
                    {processing ? 'Saving…' : submitLabel}
                </button>
            </div>
        </form>
    );
}