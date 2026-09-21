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

interface ServiceFormValues {
    title: string;
    slug: string;
    description: string;
    service_category_id: number | '';
    price: number | '';
    price_type: string;
    features: string[];
    technologies: string[];
    is_featured: boolean;
    sort_order: number;
    status: boolean;
    featured_image_file: File | null;
}

interface Props {
    categories: Category[];
    initial?: Partial<ServiceFormValues>;
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
    featuredImageUrl?: string | null;
}

const textareaClass =
    'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export default function ServiceForm({
    categories,
    initial,
    submitLabel,
    action,
    method,
    featuredImageUrl,
}: Props) {
    const { data, setData, post, put, processing, errors } =
        useForm<ServiceFormValues>({
            title: initial?.title ?? '',
            slug: initial?.slug ?? '',
            description: initial?.description ?? '',
            service_category_id: initial?.service_category_id ?? '',
            price: initial?.price ?? '',
            price_type: initial?.price_type ?? 'fixed',
            features: initial?.features ?? [],
            technologies: initial?.technologies ?? [],
            is_featured: initial?.is_featured ?? false,
            sort_order: initial?.sort_order ?? 0,
            status: initial?.status ?? true,
            featured_image_file: null,
        });

    const [featureInput, setFeatureInput] = useState('');
    const [techInput, setTechInput] = useState('');

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const hasFile = data.featured_image_file instanceof File;

        const options = {
            ...(hasFile ? { forceFormData: true } : {}),
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title:
                        method === 'post'
                            ? 'Service created!'
                            : 'Service updated!',
                    text:
                        method === 'post'
                            ? 'Your new service has been saved.'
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

    const addFeature = () => {
        const t = featureInput.trim();
        if (!t || data.features.includes(t)) return;
        setData('features', [...data.features, t]);
        setFeatureInput('');
    };

    const removeFeature = (f: string) =>
        setData('features', data.features.filter((x) => x !== f));

    const addTech = () => {
        const t = techInput.trim();
        if (!t || data.technologies.includes(t)) return;
        setData('technologies', [...data.technologies, t]);
        setTechInput('');
    };

    const removeTech = (t: string) =>
        setData('technologies', data.technologies.filter((x) => x !== t));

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
                            placeholder="e.g. Smart Home Installation"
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
                        <Label htmlFor="description">Description</Label>
                        <textarea
                            id="description"
                            rows={10}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Describe the service…"
                            className={textareaClass}
                        />
                        {errors.description && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.description}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label>Features</Label>
                        <div className="mb-2 flex flex-wrap gap-1">
                            {data.features.map((f) => (
                                <span
                                    key={f}
                                    className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs"
                                >
                                    {f}
                                    <button
                                        type="button"
                                        onClick={() => removeFeature(f)}
                                        className="hover:text-red-500"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Input
                                value={featureInput}
                                onChange={(e) => setFeatureInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addFeature();
                                    }
                                }}
                                placeholder="Add feature and press Enter"
                            />
                            <Button type="button" variant="outline" onClick={addFeature}>
                                Add
                            </Button>
                        </div>
                    </div>

                    <div>
                        <Label>Technologies</Label>
                        <div className="mb-2 flex flex-wrap gap-1">
                            {data.technologies.map((t) => (
                                <span
                                    key={t}
                                    className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs"
                                >
                                    {t}
                                    <button
                                        type="button"
                                        onClick={() => removeTech(t)}
                                        className="hover:text-red-500"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Input
                                value={techInput}
                                onChange={(e) => setTechInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addTech();
                                    }
                                }}
                                placeholder="Add technology and press Enter"
                            />
                            <Button type="button" variant="outline" onClick={addTech}>
                                Add
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Side column */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <input
                            id="status"
                            type="checkbox"
                            checked={data.status}
                            onChange={(e) => setData('status', e.target.checked)}
                        />
                        <Label htmlFor="status">Active</Label>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="is_featured"
                            type="checkbox"
                            checked={data.is_featured}
                            onChange={(e) => setData('is_featured', e.target.checked)}
                        />
                        <Label htmlFor="is_featured">Featured service</Label>
                    </div>

                    <div>
                        <Label htmlFor="service_category_id">Category</Label>
                        <select
                            id="service_category_id"
                            value={data.service_category_id}
                            onChange={(e) =>
                                setData(
                                    'service_category_id',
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
                        {errors.service_category_id && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.service_category_id}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="price">Price</Label>
                        <Input
                            id="price"
                            type="number"
                            step="0.01"
                            min={0}
                            value={data.price}
                            onChange={(e) =>
                                setData(
                                    'price',
                                    e.target.value === ''
                                        ? ''
                                        : Number(e.target.value),
                                )
                            }
                            placeholder="0.00"
                        />
                        {errors.price && (
                            <p className="mt-1 text-xs text-red-500">{errors.price}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="price_type">Price type</Label>
                        <select
                            id="price_type"
                            value={data.price_type}
                            onChange={(e) => setData('price_type', e.target.value)}
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        >
                            <option value="fixed">Fixed</option>
                            <option value="hourly">Hourly</option>
                            <option value="daily">Daily</option>
                            <option value="monthly">Monthly</option>
                            <option value="custom">Custom / Quote</option>
                        </select>
                    </div>

                    <div>
                        <Label htmlFor="sort_order">Sort order</Label>
                        <Input
                            id="sort_order"
                            type="number"
                            min={0}
                            value={data.sort_order}
                            onChange={(e) =>
                                setData('sort_order', Number(e.target.value))
                            }
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                            Lower numbers appear first.
                        </p>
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