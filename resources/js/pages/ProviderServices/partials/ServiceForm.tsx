import React from 'react';
import { useForm } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { Save } from 'lucide-react';

interface ServiceValues {
    name: string;
    emoji: string;
    description: string;
    category_id: number | '';
    price_etb: number | '';
    is_active: boolean;
}

interface Props {
    initial?: Partial<ServiceValues>;
    categories: { id: number; name: string }[];
    submitLabel: string;
    action: string;
    method: 'post' | 'put';
}

const inputCls =
    'w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/30';

export default function ProviderServiceForm({ initial, categories, submitLabel, action, method }: Props) {
    const { data, setData, post, processing, errors, transform } = useForm<ServiceValues>({
        name: initial?.name ?? '',
        emoji: initial?.emoji ?? '',
        description: initial?.description ?? '',
        category_id: initial?.category_id ?? '',
        price_etb: initial?.price_etb ?? '',
        is_active: initial?.is_active ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        transform((payload) => {
            const out: Record<string, any> = {
                ...payload,
                is_active: payload.is_active ? '1' : '0',
            };
            if (out.category_id === '') delete out.category_id;
            if (out.price_etb === '') delete out.price_etb;
            if (method === 'put') out._method = 'PUT';
            return out;
        });

        post(action, {
            onSuccess: () => Swal.fire({ icon: 'success', title: method === 'post' ? 'Created!' : 'Updated!', timer: 1500, showConfirmButton: false }),
            onError: (errs) => {
                const first = Object.values(errs)[0];
                Swal.fire({ icon: 'error', title: 'Check the form', text: first as string });
            },
        });
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
                <div>
                    <label className="mb-1 block text-sm font-medium">Service name *</label>
                    <input className={inputCls} value={data.name} onChange={(e) => setData('name', e.target.value)} maxLength={160} placeholder="e.g. Home plumbing repair" />
                    {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium">Emoji / icon</label>
                    <input className={inputCls} value={data.emoji} onChange={(e) => setData('emoji', e.target.value)} maxLength={16} placeholder="🔧" />
                </div>

                <div className="md:col-span-2">
                    <label className="mb-1 block text-sm font-medium">Description</label>
                    <textarea className={inputCls} rows={4} maxLength={2000} value={data.description} onChange={(e) => setData('description', e.target.value)} placeholder="Describe what the service includes…" />
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium">Category</label>
                    <select className={inputCls} value={data.category_id} onChange={(e) => setData('category_id', e.target.value === '' ? '' : Number(e.target.value))}>
                        <option value="">— none —</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium">Price (ETB)</label>
                    <input type="number" min={0} step="0.01" className={inputCls} value={data.price_etb} onChange={(e) => setData('price_etb', e.target.value === '' ? '' : Number(e.target.value))} placeholder="0.00" />
                </div>

                <div className="md:col-span-2">
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={!!data.is_active} onChange={(e) => setData('is_active', e.target.checked)} />
                        Show this service to customers (active)
                    </label>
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