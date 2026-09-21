import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Building2, User as UserIcon, MapPin, CreditCard, FileText,
    Save, CheckCircle2, XCircle, Clock, AlertCircle, Edit3,
} from 'lucide-react';

// ---------- Types ----------
interface ClientSelf {
    id: number;
    company_name: string;
    legal_name: string | null;
    tin_number: string | null;
    business_license_no: string | null;
    industry: string | null;
    company_size: string | null;
    established_year: number | null;
    website: string | null;
    contact_name: string | null;
    contact_title: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    contact_alt_phone: string | null;
    address_line: string | null;
    city: string | null;
    sub_city: string | null;
    woreda: string | null;
    country: string | null;
    status: 'pending' | 'approved' | 'rejected';
    rejection_reason: string | null;
    submitted_at: string | null;
    approved_at: string | null;
}

interface Props {
    client: ClientSelf | null;
    forceForm?: boolean;
    user: { id: number; name: string; email: string };
}

// ---------- Style ----------
const containerClasses = 'p-4 md:p-6 max-w-5xl mx-auto';
const cardClasses = 'bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 md:p-6';
const inputClasses =
    'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClasses = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
const btnPrimary =
    'inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition disabled:opacity-50';
const btnSecondary =
    'inline-flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md transition';
const sectionTitle = 'flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4';

// ---------- Component ----------
export default function ClientOnboardingRegister({
    client, forceForm = false, user,
}: Props) {
    const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');
    const swalDark = {
        background: isDark ? '#1f2937' : '#fff',
        color: isDark ? '#f3f4f6' : '#111827',
    };

    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [form, setForm] = useState({
        company_name: client?.company_name || '',
        legal_name: client?.legal_name || '',
        tin_number: client?.tin_number || '',
        business_license_no: client?.business_license_no || '',
        industry: client?.industry || '',
        company_size: client?.company_size || '',
        established_year: client?.established_year || '',
        website: client?.website || '',

        contact_name: client?.contact_name || user.name,
        contact_title: client?.contact_title || '',
        contact_email: client?.contact_email || user.email,
        contact_phone: client?.contact_phone || '',
        contact_alt_phone: client?.contact_alt_phone || '',

        address_line: client?.address_line || '',
        city: client?.city || '',
        sub_city: client?.sub_city || '',
        woreda: client?.woreda || '',
        country: client?.country || 'Ethiopia',

        billing_email: '',
        billing_phone: '',
        billing_address: '',
        preferred_payment: '',
        bank_name: '',
        bank_account_name: '',
        bank_account_number: '',
    });

    const [files, setFiles] = useState<{
        license_document: File | null;
        tin_document: File | null;
        logo: File | null;
    }>({
        license_document: null,
        tin_document: null,
        logo: null,
    });

    const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => {
            if (v !== null && v !== undefined && v !== '') fd.append(k, v as any);
        });
        if (files.license_document) fd.append('license_document', files.license_document);
        if (files.tin_document) fd.append('tin_document', files.tin_document);
        if (files.logo) fd.append('logo', files.logo);

        try {
            const res = await fetch('/client-onboarding', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN':
                        (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
                    Accept: 'application/json',
                },
                body: fd,
            });

            if (res.status === 422) {
                const data = await res.json();
                setErrors(data.errors || {});
                Swal.fire({ icon: 'error', title: 'Validation Error', text: 'Please check the form.', ...swalDark });
                return;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.errors?.error || 'Submission failed.');
            }

            await Swal.fire({
                icon: 'success',
                title: 'Submitted',
                text: client?.status === 'rejected'
                    ? 'Your application has been resubmitted.'
                    : 'Your application has been submitted.',
                timer: 1400,
                showConfirmButton: false,
                ...swalDark,
            });
            router.get('/client-onboarding');
        } catch (err: any) {
            Swal.fire({ icon: 'error', title: 'Error', text: err.message, ...swalDark });
        } finally {
            setProcessing(false);
        }
    };

    // ---------- Status panel (already applied) ----------
    const showStatusPanel = client && !forceForm;

    if (showStatusPanel && client) {
        const statusStyles: Record<string, string> = {
            pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
            approved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
            rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
        };
        const StatusIcon =
            client.status === 'approved' ? CheckCircle2 : client.status === 'rejected' ? XCircle : Clock;

        return (
            <AppLayout>
                <Head title="Corporate Application Status" />
                <div className={containerClasses}>
                    <div className={cardClasses}>
                        <div className="text-center mb-6">
                            <StatusIcon
                                size={56}
                                className={`mx-auto mb-3 ${
                                    client.status === 'approved'
                                        ? 'text-green-600'
                                        : client.status === 'rejected'
                                        ? 'text-red-600'
                                        : 'text-yellow-600'
                                }`}
                            />
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {client.company_name}
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm mt-3 ${statusStyles[client.status]}`}
                            >
                                <StatusIcon size={14} /> {client.status.toUpperCase()}
                            </span>
                        </div>

                        {client.status === 'pending' && (
                            <div className="p-4 rounded-md bg-yellow-50 dark:bg-yellow-900/20 text-sm text-yellow-800 dark:text-yellow-200 flex items-start gap-2">
                                <Clock size={16} className="mt-0.5 shrink-0" />
                                <div>
                                    Submitted on{' '}
                                    {client.submitted_at
                                        ? new Date(client.submitted_at).toLocaleString()
                                        : '—'}
                                    . Our team will review your application.
                                </div>
                            </div>
                        )}

                        {client.status === 'approved' && (
                            <div className="p-4 rounded-md bg-green-50 dark:bg-green-900/20 text-sm text-green-800 dark:text-green-200 flex items-start gap-2">
                                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                                <div>
                                    Approved on{' '}
                                    {client.approved_at
                                        ? new Date(client.approved_at).toLocaleString()
                                        : '—'}
                                    . You can now use corporate features.
                                </div>
                            </div>
                        )}

                        {client.status === 'rejected' && (
                            <div className="space-y-4">
                                <div className="p-4 rounded-md bg-red-50 dark:bg-red-900/20 text-sm text-red-800 dark:text-red-200 flex items-start gap-2">
                                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                    <div>
                                        <div className="font-semibold mb-1">Rejection reason</div>
                                        <div>{client.rejection_reason || 'No reason provided.'}</div>
                                    </div>
                                </div>

                                <div className="p-3 rounded-md bg-blue-50 dark:bg-blue-900/20 text-xs text-blue-800 dark:text-blue-200">
                                    You can review the reason above, update your details, and resubmit the application.
                                    Your previous data is preserved and pre-filled in the form.
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        className={btnPrimary}
                                        onClick={() => router.get('/client-onboarding?resubmit=1')}
                                    >
                                        <Edit3 size={16} /> Edit & Resubmit
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </AppLayout>
        );
    }

    // ---------- Form (fresh OR resubmit) ----------
    const isResubmit = client?.status === 'rejected' && forceForm;

    return (
        <AppLayout>
            <Head title={isResubmit ? 'Edit & Resubmit Application' : 'Corporate Client Onboarding'} />
            <div className={containerClasses}>
                {isResubmit && (
                    <button className={btnSecondary + ' mb-4'} onClick={() => router.get('/client-onboarding')}>
                        ← Back to status
                    </button>
                )}

                <div className="flex items-center gap-3 mb-6">
                    <Building2 size={28} className="text-blue-600" />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {isResubmit ? 'Edit & Resubmit Application' : 'Corporate Client Onboarding'}
                        </h1>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {isResubmit
                                ? 'Update the details below and resubmit for review.'
                                : 'Submit your company information for review.'}
                        </p>
                    </div>
                </div>

                {isResubmit && client?.rejection_reason && (
                    <div className="mb-6 p-4 rounded-md bg-red-50 dark:bg-red-900/20 text-sm text-red-800 dark:text-red-200 flex items-start gap-2">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" />
                        <div>
                            <div className="font-semibold mb-1">Previous rejection reason</div>
                            <div>{client.rejection_reason}</div>
                        </div>
                    </div>
                )}

                <form onSubmit={submit} className={cardClasses + ' space-y-8'}>
                    {/* Company Information */}
                    <section>
                        <h2 className={sectionTitle}>
                            <Building2 size={18} /> Company Information
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className={labelClasses}>Company Name *</label>
                                <input
                                    className={inputClasses}
                                    value={form.company_name}
                                    onChange={(e) => set('company_name', e.target.value)}
                                    required
                                />
                                {errors.company_name && <p className="text-red-500 text-xs mt-1">{errors.company_name}</p>}
                            </div>
                            <div>
                                <label className={labelClasses}>Legal Name</label>
                                <input className={inputClasses} value={form.legal_name} onChange={(e) => set('legal_name', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>TIN Number *</label>
                                <input className={inputClasses} value={form.tin_number} onChange={(e) => set('tin_number', e.target.value)} required />
                                {errors.tin_number && <p className="text-red-500 text-xs mt-1">{errors.tin_number}</p>}
                            </div>
                            <div>
                                <label className={labelClasses}>Business License No.</label>
                                <input className={inputClasses} value={form.business_license_no} onChange={(e) => set('business_license_no', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Industry</label>
                                <input className={inputClasses} value={form.industry} onChange={(e) => set('industry', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Company Size</label>
                                <select className={inputClasses} value={form.company_size} onChange={(e) => set('company_size', e.target.value)}>
                                    <option value="">—</option>
                                    <option value="1-10">1-10</option>
                                    <option value="11-50">11-50</option>
                                    <option value="51-200">51-200</option>
                                    <option value="201-500">201-500</option>
                                    <option value="500+">500+</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClasses}>Established Year</label>
                                <input type="number" className={inputClasses} value={form.established_year} onChange={(e) => set('established_year', e.target.value)} min={1800} max={new Date().getFullYear()} />
                            </div>
                            <div className="md:col-span-2">
                                <label className={labelClasses}>Website</label>
                                <input className={inputClasses} value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://example.com" />
                            </div>
                        </div>
                    </section>

                    {/* Primary Contact */}
                    <section>
                        <h2 className={sectionTitle}><UserIcon size={18} /> Primary Contact</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClasses}>Contact Name *</label>
                                <input className={inputClasses} value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelClasses}>Title</label>
                                <input className={inputClasses} value={form.contact_title} onChange={(e) => set('contact_title', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Contact Email *</label>
                                <input type="email" className={inputClasses} value={form.contact_email} onChange={(e) => set('contact_email', e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelClasses}>Contact Phone *</label>
                                <input className={inputClasses} value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelClasses}>Alternate Phone</label>
                                <input className={inputClasses} value={form.contact_alt_phone} onChange={(e) => set('contact_alt_phone', e.target.value)} />
                            </div>
                        </div>
                    </section>

                    {/* Address */}
                    <section>
                        <h2 className={sectionTitle}><MapPin size={18} /> Address</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className={labelClasses}>Address Line *</label>
                                <input className={inputClasses} value={form.address_line} onChange={(e) => set('address_line', e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelClasses}>City *</label>
                                <input className={inputClasses} value={form.city} onChange={(e) => set('city', e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelClasses}>Sub City</label>
                                <input className={inputClasses} value={form.sub_city} onChange={(e) => set('sub_city', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Woreda</label>
                                <input className={inputClasses} value={form.woreda} onChange={(e) => set('woreda', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Country *</label>
                                <input className={inputClasses} value={form.country} onChange={(e) => set('country', e.target.value)} required />
                            </div>
                        </div>
                    </section>

                    {/* Billing */}
                    <section>
                        <h2 className={sectionTitle}><CreditCard size={18} /> Billing</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClasses}>Billing Email</label>
                                <input type="email" className={inputClasses} value={form.billing_email} onChange={(e) => set('billing_email', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Billing Phone</label>
                                <input className={inputClasses} value={form.billing_phone} onChange={(e) => set('billing_phone', e.target.value)} />
                            </div>
                            <div className="md:col-span-2">
                                <label className={labelClasses}>Billing Address</label>
                                <input className={inputClasses} value={form.billing_address} onChange={(e) => set('billing_address', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Preferred Payment</label>
                                <select className={inputClasses} value={form.preferred_payment} onChange={(e) => set('preferred_payment', e.target.value)}>
                                    <option value="">—</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                    <option value="cheque">Cheque</option>
                                    <option value="cash">Cash</option>
                                    <option value="credit">Credit</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClasses}>Bank Name</label>
                                <input className={inputClasses} value={form.bank_name} onChange={(e) => set('bank_name', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Account Name</label>
                                <input className={inputClasses} value={form.bank_account_name} onChange={(e) => set('bank_account_name', e.target.value)} />
                            </div>
                            <div>
                                <label className={labelClasses}>Account Number</label>
                                <input className={inputClasses} value={form.bank_account_number} onChange={(e) => set('bank_account_number', e.target.value)} />
                            </div>
                        </div>
                    </section>

                    {/* Documents */}
                    <section>
                        <h2 className={sectionTitle}><FileText size={18} /> Documents</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className={labelClasses}>Business License</label>
                                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className={inputClasses} onChange={(e) => setFiles({ ...files, license_document: e.target.files?.[0] || null })} />
                            </div>
                            <div>
                                <label className={labelClasses}>TIN Document</label>
                                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className={inputClasses} onChange={(e) => setFiles({ ...files, tin_document: e.target.files?.[0] || null })} />
                            </div>
                            <div>
                                <label className={labelClasses}>Company Logo</label>
                                <input type="file" accept=".jpg,.jpeg,.png,.svg,.webp" className={inputClasses} onChange={(e) => setFiles({ ...files, logo: e.target.files?.[0] || null })} />
                            </div>
                        </div>
                        {isResubmit && (
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                <AlertCircle size={12} />
                                Leave files empty to keep previously uploaded documents.
                            </p>
                        )}
                    </section>

                    <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <button type="submit" className={btnPrimary} disabled={processing}>
                            <Save size={18} />
                            {processing
                                ? 'Submitting…'
                                : isResubmit
                                ? 'Resubmit Application'
                                : 'Submit Application'}
                        </button>
                        {isResubmit && (
                            <button
                                type="button"
                                className={btnSecondary}
                                onClick={() => router.get('/client-onboarding')}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}