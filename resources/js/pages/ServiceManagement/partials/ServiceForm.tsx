import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router, useForm } from '@inertiajs/react';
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

/* ──────────────────────────────────────────────────────────
   Validation rules & helpers
   ────────────────────────────────────────────────────────── */

const RULES = {
    title:        { min: 3, max: 150 },
    slug:         { min: 3, max: 150 },
    description:  { min: 0, max: 5000 },
    feature:      { min: 2, max: 100 },
    technology:   { min: 1, max: 50 },
    price:        { min: 0, max: 10_000_000 },
    sortOrder:    { min: 0, max: 99999 },
    imageMaxMB:   4,
    maxFeatures:  30,
    maxTechs:     30,
};

const ALLOWED_PRICE_TYPES = ['fixed', 'hourly', 'daily', 'monthly', 'custom'];

function normalizeSlug(s: string): string {
    return s
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function capitalizeFirst(s: string): string {
    const t = s.trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/* ────────────────────────────────────────────────────────── */

export default function ServiceForm({
    categories,
    initial,
    submitLabel,
    action,
    method,
    featuredImageUrl,
}: Props) {
    const { data, setData, post, processing, errors, transform } =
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
    const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

    /* ── Client-side validation ── */
    const validate = (v: ServiceFormValues): Record<string, string> => {
        const errs: Record<string, string> = {};

        // Title
        const title = v.title.trim();
        if (!title) {
            errs.title = 'Title is required.';
        } else if (title.length < RULES.title.min) {
            errs.title = `Title must be at least ${RULES.title.min} characters.`;
        } else if (title.length > RULES.title.max) {
            errs.title = `Title cannot exceed ${RULES.title.max} characters.`;
        } else if (!/^[A-Z0-9]/.test(title)) {
            errs.title = 'Title must start with an uppercase letter or number.';
        }

        // Slug (optional; if present must be valid)
        if (v.slug && v.slug !== normalizeSlug(v.slug)) {
            errs.slug = 'Slug may only contain lowercase letters, numbers, and dashes.';
        } else if (v.slug && v.slug.length < RULES.slug.min) {
            errs.slug = `Slug must be at least ${RULES.slug.min} characters.`;
        }

        // Description
        if (v.description && v.description.length > RULES.description.max) {
            errs.description = `Description cannot exceed ${RULES.description.max} characters.`;
        }

        // Category
        if (v.service_category_id === '') {
            errs.service_category_id = 'Please choose a category.';
        }

        // Price
        if (v.price !== '') {
            const p = Number(v.price);
            if (Number.isNaN(p) || p < RULES.price.min) {
                errs.price = 'Price must be a positive number.';
            } else if (p > RULES.price.max) {
                errs.price = `Price cannot exceed ${RULES.price.max.toLocaleString()}.`;
            }
        }

        // Price type
        if (!ALLOWED_PRICE_TYPES.includes(v.price_type)) {
            errs.price_type = 'Invalid price type.';
        }

        // Sort order
        if (v.sort_order < RULES.sortOrder.min || v.sort_order > RULES.sortOrder.max) {
            errs.sort_order = `Sort order must be between ${RULES.sortOrder.min} and ${RULES.sortOrder.max}.`;
        }

        // Features
        if (v.features.length > RULES.maxFeatures) {
            errs.features = `Maximum ${RULES.maxFeatures} features allowed.`;
        }
        for (const f of v.features) {
            if (f.length < RULES.feature.min || f.length > RULES.feature.max) {
                errs.features = `Each feature must be ${RULES.feature.min}–${RULES.feature.max} characters.`;
                break;
            }
        }

        // Technologies
        if (v.technologies.length > RULES.maxTechs) {
            errs.technologies = `Maximum ${RULES.maxTechs} technologies allowed.`;
        }
        for (const t of v.technologies) {
            if (t.length < RULES.technology.min || t.length > RULES.technology.max) {
                errs.technologies = `Each technology must be ${RULES.technology.min}–${RULES.technology.max} characters.`;
                break;
            }
        }

        // Featured image
        const f = v.featured_image_file;
        if (f) {
            if (!f.type.startsWith('image/')) {
                errs.featured_image_file = 'File must be an image.';
            } else if (f.size > RULES.imageMaxMB * 1024 * 1024) {
                errs.featured_image_file = `Image must be smaller than ${RULES.imageMaxMB} MB.`;
            }
        }

        return errs;
    };

    /* ── Field handlers ── */

    const handleTitleBlur = () => {
        if (data.title) setData('title', capitalizeFirst(data.title));
    };

    const handleSlugBlur = () => {
        if (data.slug) setData('slug', normalizeSlug(data.slug));
    };

    const handleSortOrderChange = (v: string) => {
        const n = v === '' ? 0 : Number(v);
        if (Number.isNaN(n)) return;
        setData('sort_order', Math.max(0, Math.min(RULES.sortOrder.max, n)));
    };

    /* ── Submit ── */

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const errs = validate(data);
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

        // Normalize on the way out
        transform((payload) => {
            const out: Record<string, any> = { ...payload };

            if (!hasFile) {
                delete out.featured_image_file;
            }

            if (out.slug) out.slug = normalizeSlug(out.slug);
            if (out.title) out.title = out.title.trim();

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
                    title: method === 'post' ? 'Service created!' : 'Service updated!',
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

        // Always POST — `_method: PUT` in payload handles routing for edits
        post(action, options);
    };

    /* ── Feature/tech helpers ── */

    const addFeature = () => {
        const t = featureInput.trim();
        if (!t) return;

        if (t.length < RULES.feature.min || t.length > RULES.feature.max) {
            setLocalErrors((p) => ({
                ...p,
                features: `Feature must be ${RULES.feature.min}–${RULES.feature.max} characters.`,
            }));
            return;
        }
        if (data.features.includes(t)) {
            setLocalErrors((p) => ({ ...p, features: 'That feature is already added.' }));
            return;
        }
        if (data.features.length >= RULES.maxFeatures) {
            setLocalErrors((p) => ({
                ...p,
                features: `Maximum ${RULES.maxFeatures} features allowed.`,
            }));
            return;
        }

        setData('features', [...data.features, t]);
        setFeatureInput('');
        setLocalErrors((p) => {
            const { features, ...rest } = p;
            return rest;
        });
    };

    const removeFeature = (f: string) =>
        setData('features', data.features.filter((x) => x !== f));

    const addTech = () => {
        const t = techInput.trim();
        if (!t) return;

        if (t.length < RULES.technology.min || t.length > RULES.technology.max) {
            setLocalErrors((p) => ({
                ...p,
                technologies: `Technology must be ${RULES.technology.min}–${RULES.technology.max} characters.`,
            }));
            return;
        }
        if (data.technologies.includes(t)) {
            setLocalErrors((p) => ({
                ...p,
                technologies: 'That technology is already added.',
            }));
            return;
        }
        if (data.technologies.length >= RULES.maxTechs) {
            setLocalErrors((p) => ({
                ...p,
                technologies: `Maximum ${RULES.maxTechs} technologies allowed.`,
            }));
            return;
        }

        setData('technologies', [...data.technologies, t]);
        setTechInput('');
        setLocalErrors((p) => {
            const { technologies, ...rest } = p;
            return rest;
        });
    };

    const removeTech = (t: string) =>
        setData('technologies', data.technologies.filter((x) => x !== t));

    /* ── Merged errors ── */
    const err = (field: string) =>
        localErrors[field] ?? (errors as Record<string, string>)[field];

    return (
        <form onSubmit={submit} className="space-y-6" encType="multipart/form-data" noValidate>
            <div className="grid gap-6 md:grid-cols-3">
                {/* Main column */}
                <div className="space-y-4 md:col-span-2">
                    <div>
                        <Label htmlFor="title">
                            Title <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            onBlur={handleTitleBlur}
                            placeholder="e.g. Smart Home Installation"
                            maxLength={RULES.title.max}
                            aria-invalid={!!err('title')}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            {err('title') ? (
                                <p className="text-xs text-red-500">{err('title')}</p>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Minimum {RULES.title.min} characters.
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
                            onChange={(e) => setData('slug', e.target.value)}
                            onBlur={handleSlugBlur}
                            placeholder="auto-generated from title"
                            maxLength={RULES.slug.max}
                            aria-invalid={!!err('slug')}
                        />
                        {err('slug') ? (
                            <p className="mt-1 text-xs text-red-500">{err('slug')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Only lowercase letters, numbers, and dashes. Auto-generated if blank.
                            </p>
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
                            maxLength={RULES.description.max}
                            aria-invalid={!!err('description')}
                        />
                        <div className="mt-1 flex items-center justify-between">
                            {err('description') ? (
                                <p className="text-xs text-red-500">{err('description')}</p>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Optional.
                                </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                                {data.description.length}/{RULES.description.max}
                            </span>
                        </div>
                    </div>

                    {/* Features */}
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
                                        aria-label={`Remove feature ${f}`}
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
                                        e.stopPropagation();
                                        addFeature();
                                    }
                                }}
                                placeholder="Add feature and press Enter"
                                maxLength={RULES.feature.max}
                            />
                            <Button type="button" variant="outline" onClick={addFeature}>
                                Add
                            </Button>
                        </div>
                        {err('features') ? (
                            <p className="mt-1 text-xs text-red-500">{err('features')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                {data.features.length}/{RULES.maxFeatures} · each {RULES.feature.min}–{RULES.feature.max} characters.
                            </p>
                        )}
                    </div>

                    {/* Technologies */}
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
                                        aria-label={`Remove technology ${t}`}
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
                                        e.stopPropagation();
                                        addTech();
                                    }
                                }}
                                placeholder="Add technology and press Enter"
                                maxLength={RULES.technology.max}
                            />
                            <Button type="button" variant="outline" onClick={addTech}>
                                Add
                            </Button>
                        </div>
                        {err('technologies') ? (
                            <p className="mt-1 text-xs text-red-500">{err('technologies')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                {data.technologies.length}/{RULES.maxTechs} · each {RULES.technology.min}–{RULES.technology.max} characters.
                            </p>
                        )}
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
                        <Label htmlFor="service_category_id">
                            Category <span className="text-red-500">*</span>
                        </Label>
                        <select
                            id="service_category_id"
                            value={data.service_category_id}
                            onChange={(e) =>
                                setData(
                                    'service_category_id',
                                    e.target.value ? Number(e.target.value) : ''
                                )
                            }
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                            aria-invalid={!!err('service_category_id')}
                        >
                            <option value="">— Choose a category —</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        {err('service_category_id') && (
                            <p className="mt-1 text-xs text-red-500">{err('service_category_id')}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="price">Price</Label>
                        <Input
                            id="price"
                            type="number"
                            step="0.01"
                            min={0}
                            max={RULES.price.max}
                            value={data.price}
                            onChange={(e) =>
                                setData(
                                    'price',
                                    e.target.value === '' ? '' : Number(e.target.value)
                                )
                            }
                            placeholder="0.00"
                            aria-invalid={!!err('price')}
                        />
                        {err('price') ? (
                            <p className="mt-1 text-xs text-red-500">{err('price')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Leave blank for "Contact for price".
                            </p>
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
                            min={RULES.sortOrder.min}
                            max={RULES.sortOrder.max}
                            value={data.sort_order}
                            onChange={(e) => handleSortOrderChange(e.target.value)}
                            aria-invalid={!!err('sort_order')}
                        />
                        {err('sort_order') ? (
                            <p className="mt-1 text-xs text-red-500">{err('sort_order')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                Lower numbers appear first.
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
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) =>
                                setData('featured_image_file', e.target.files?.[0] ?? null)
                            }
                            className="block w-full text-sm"
                        />
                        {err('featured_image_file') ? (
                            <p className="mt-1 text-xs text-red-500">{err('featured_image_file')}</p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                PNG, JPG, WEBP, or GIF. Max {RULES.imageMaxMB} MB.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => window.history.back()}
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