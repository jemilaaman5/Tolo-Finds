import React, { useCallback, useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Building2, User as UserIcon, MapPin, CreditCard, FileText,
    Save, CheckCircle2, XCircle, Clock, AlertCircle, Edit3,
    Info, ShieldCheck, Upload, Lightbulb, ChevronLeft, ChevronRight,
    Check, Cloud, CloudOff, Loader2,
} from 'lucide-react';

/* ──────────────────────────────────────────────────────────
   Types
   ────────────────────────────────────────────────────────── */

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
    status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'suspended';
    rejection_reason: string | null;
    submitted_at: string | null;
    approved_at: string | null;
}

interface Props {
    client: ClientSelf | null;
    forceForm?: boolean;
    user: { id: number; name: string; email: string };
}

/* ──────────────────────────────────────────────────────────
   Validation & helpers
   ────────────────────────────────────────────────────────── */

const RULES = {
    company_name: { min: 2, max: 200 },
    tin_number:   { min: 6, max: 30 },
    contact_name: { min: 2, max: 120 },
    address_line: { min: 3, max: 250 },
    city:         { min: 2, max: 100 },
    country:      { min: 2, max: 100 },
    fileMaxMB:    5,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{7,25}$/;
const URL_RE   = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/.*)?$/i;

const STEPS = [
    { id: 1, key: 'company',  title: 'Company',   icon: Building2, desc: 'Legal & business basics' },
    { id: 2, key: 'contact',  title: 'Contact',   icon: UserIcon,  desc: 'Who we should reach' },
    { id: 3, key: 'address',  title: 'Address',   icon: MapPin,    desc: 'Your office location' },
    { id: 4, key: 'billing',  title: 'Billing',   icon: CreditCard, desc: 'Optional payment info' },
    { id: 5, key: 'docs',     title: 'Documents', icon: FileText,  desc: 'Upload & review' },
];

/* ──────────────────────────────────────────────────────────
   Styles
   ────────────────────────────────────────────────────────── */

const inputBase =
    'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none transition ' +
    'focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ' +
    'dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-500 ' +
    'disabled:opacity-60';

const inputOk    = 'border-gray-300 dark:border-gray-700';
const inputError = 'border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-red-500/20';

const labelCls = 'block text-[13px] font-semibold text-gray-800 dark:text-gray-200 mb-1.5';

const btnPrimary =
    'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed';

const btnSecondary =
    'inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 disabled:opacity-50';

/* ──────────────────────────────────────────────────────────
   Component
   ────────────────────────────────────────────────────────── */

export default function ClientOnboardingRegister({
    client,
    forceForm = false,
    user,
}: Props) {
    const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');

    const swalDark = {
        background: isDark ? '#1f2937' : '#fff',
        color: isDark ? '#f3f4f6' : '#111827',
    };

    /* ── Step state ── */
    const [step, setStep] = useState(1);
    const [maxStepReached, setMaxStepReached] = useState(1);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

    /* ── Autosave state ── */
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

    /* ── Form state ── */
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

    /* ──────────────────────────────────────────
       Autosave — fires ONLY when goNext() is called
       ────────────────────────────────────────── */

    const saveProgress = useCallback(async () => {
        setSaveState('saving');

        const csrf =
            (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

        try {
            const res = await fetch('/client-onboarding/save-step', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrf,
                    Accept: 'application/json',
                },
                body: JSON.stringify(form),
            });

            if (!res.ok) {
                setSaveState('error');
                return;
            }

            setSaveState('saved');
            setLastSavedAt(new Date());
        } catch {
            setSaveState('error');
        }
    }, [form]);

    // Reset the "saved" badge after 3 seconds
    useEffect(() => {
        if (saveState === 'saved') {
            const t = window.setTimeout(() => setSaveState('idle'), 3000);
            return () => window.clearTimeout(t);
        }
    }, [saveState]);

    /* ──────────────────────────────────────────
       Per-step validation
       ────────────────────────────────────────── */

    const validateStep = (stepId: number): Record<string, string> => {
        const errs: Record<string, string> = {};
        const f = form;

        if (stepId === 1) {
            if (!f.company_name.trim()) errs.company_name = 'Company name is required.';
            else if (f.company_name.trim().length < RULES.company_name.min)
                errs.company_name = `Minimum ${RULES.company_name.min} characters.`;
            else if (f.company_name.trim().length > RULES.company_name.max)
                errs.company_name = `Max ${RULES.company_name.max} characters.`;

            if (!f.tin_number.trim()) errs.tin_number = 'TIN is required.';
            else if (!/^[0-9]+$/.test(f.tin_number.trim())) errs.tin_number = 'Digits only.';
            else if (f.tin_number.trim().length < RULES.tin_number.min)
                errs.tin_number = `Minimum ${RULES.tin_number.min} digits.`;

            if (f.website && !URL_RE.test(f.website.trim())) errs.website = 'Invalid URL.';

            if (f.established_year) {
                const y = Number(f.established_year);
                const cy = new Date().getFullYear();
                if (Number.isNaN(y) || y < 1800 || y > cy) errs.established_year = `1800–${cy}.`;
            }
        }

        if (stepId === 2) {
            if (!f.contact_name.trim()) errs.contact_name = 'Contact name is required.';
            else if (f.contact_name.trim().length < RULES.contact_name.min)
                errs.contact_name = `Minimum ${RULES.contact_name.min} characters.`;

            if (!f.contact_email.trim()) errs.contact_email = 'Email is required.';
            else if (!EMAIL_RE.test(f.contact_email.trim())) errs.contact_email = 'Invalid email.';

            if (!f.contact_phone.trim()) errs.contact_phone = 'Phone is required.';
            else if (!PHONE_RE.test(f.contact_phone.trim())) errs.contact_phone = 'Invalid phone.';

            if (f.contact_alt_phone && !PHONE_RE.test(f.contact_alt_phone.trim()))
                errs.contact_alt_phone = 'Invalid phone.';
        }

        if (stepId === 3) {
            if (!f.address_line.trim()) errs.address_line = 'Address is required.';
            else if (f.address_line.trim().length < RULES.address_line.min)
                errs.address_line = `Minimum ${RULES.address_line.min} characters.`;

            if (!f.city.trim()) errs.city = 'City is required.';
            else if (f.city.trim().length < RULES.city.min)
                errs.city = `Minimum ${RULES.city.min} characters.`;

            if (!f.country.trim()) errs.country = 'Country is required.';
        }

        if (stepId === 4) {
            if (f.billing_email && !EMAIL_RE.test(f.billing_email.trim()))
                errs.billing_email = 'Invalid email.';
            if (f.billing_phone && !PHONE_RE.test(f.billing_phone.trim()))
                errs.billing_phone = 'Invalid phone.';
        }

        if (stepId === 5) {
            if (files.license_document && files.license_document.size > RULES.fileMaxMB * 1024 * 1024)
                errs.license_document = `Max ${RULES.fileMaxMB} MB.`;
            if (files.tin_document && files.tin_document.size > RULES.fileMaxMB * 1024 * 1024)
                errs.tin_document = `Max ${RULES.fileMaxMB} MB.`;
            if (files.logo && files.logo.size > RULES.fileMaxMB * 1024 * 1024)
                errs.logo = `Max ${RULES.fileMaxMB} MB.`;
        }

        return errs;
    };

    /* ──────────────────────────────────────────
       Navigation — goNext triggers the ONLY autosave
       ────────────────────────────────────────── */

    const goNext = async () => {
        const stepErrs = validateStep(step);
        setLocalErrors(stepErrs);

        if (Object.keys(stepErrs).length > 0) {
            Swal.fire({
                icon: 'error',
                title: 'Please fix the errors',
                text: Object.values(stepErrs)[0],
                ...swalDark,
            });
            return;
        }

        // Save progress silently before advancing
        await saveProgress();

        setStep((s) => Math.min(STEPS.length, s + 1));
        setMaxStepReached((m) => Math.max(m, step + 1));
    };

    const goBack = () => setStep((s) => Math.max(1, s - 1));

    const jumpTo = (target: number) => {
        if (target <= maxStepReached) setStep(target);
    };

    /* ──────────────────────────────────────────
       Final submit
       ────────────────────────────────────────── */

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate every step
        const allErrs: Record<string, string> = {};
        for (const s of STEPS) {
            Object.assign(allErrs, validateStep(s.id));
        }

        // Enforce all required
        if (!form.company_name.trim()) allErrs.company_name = 'Company name is required.';
        if (!form.tin_number.trim()) allErrs.tin_number = 'TIN is required.';
        if (!form.contact_name.trim()) allErrs.contact_name = 'Contact name is required.';
        if (!form.contact_email.trim()) allErrs.contact_email = 'Contact email is required.';
        if (!form.contact_phone.trim()) allErrs.contact_phone = 'Contact phone is required.';
        if (!form.address_line.trim()) allErrs.address_line = 'Address is required.';
        if (!form.city.trim()) allErrs.city = 'City is required.';
        if (!form.country.trim()) allErrs.country = 'Country is required.';

        setLocalErrors(allErrs);

        if (Object.keys(allErrs).length > 0) {
            const firstKey = Object.keys(allErrs)[0];

            const stepForField: Record<string, number> = {
                company_name: 1, tin_number: 1, website: 1, established_year: 1,
                contact_name: 2, contact_email: 2, contact_phone: 2, contact_alt_phone: 2,
                address_line: 3, city: 3, country: 3,
                billing_email: 4, billing_phone: 4,
                license_document: 5, tin_document: 5, logo: 5,
            };
            setStep(stepForField[firstKey] ?? 1);

            Swal.fire({
                icon: 'error',
                title: 'Please fix the errors',
                text: allErrs[firstKey],
                ...swalDark,
            });
            return;
        }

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
            const csrf =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

            const res = await fetch('/client-onboarding', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrf,
                    Accept: 'application/json',
                },
                body: fd,
            });

            if (res.status === 422) {
                const data = await res.json();
                setErrors(data.errors || {});
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Error',
                    text: 'Please check the highlighted fields.',
                    ...swalDark,
                });
                return;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.errors?.error || 'Submission failed.');
            }

            await Swal.fire({
                icon: 'success',
                title: 'Submitted',
                text:
                    client?.status === 'rejected'
                        ? 'Your application has been resubmitted.'
                        : 'Your application has been submitted.',
                timer: 1500,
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

    const err = (field: string) => localErrors[field] ?? errors[field];

    /* ──────────────────────────────────────────
       Status panel (already applied)
       ────────────────────────────────────────── */

    const showStatusPanel = client && !forceForm;

    if (showStatusPanel && client) {
        const statusStyles: Record<string, string> = {
            pending:      'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
            under_review: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
            approved:     'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
            rejected:     'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
            suspended:    'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
        };
        const StatusIcon =
            client.status === 'approved'
                ? CheckCircle2
                : client.status === 'rejected'
                ? XCircle
                : Clock;

        return (
            <AppLayout>
                <Head title="Corporate Application Status" />
                <div className="mx-auto max-w-3xl p-4 md:p-6">
                    <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="text-center mb-8">
                            <StatusIcon
                                size={64}
                                className={`mx-auto mb-4 ${
                                    client.status === 'approved'
                                        ? 'text-emerald-600'
                                        : client.status === 'rejected'
                                        ? 'text-red-600'
                                        : 'text-amber-600'
                                }`}
                            />
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {client.company_name}
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide mt-4 ${statusStyles[client.status]}`}
                            >
                                <StatusIcon size={14} /> {client.status.replace('_', ' ')}
                            </span>
                        </div>

                        {(client.status === 'pending' || client.status === 'under_review') && (
                            <InfoBanner tone="amber" icon={Clock} title="Under review">
                                Submitted on{' '}
                                {client.submitted_at
                                    ? new Date(client.submitted_at).toLocaleString()
                                    : '—'}
                                . Our team will review your application within 24–48 hours.
                            </InfoBanner>
                        )}

                        {client.status === 'approved' && (
                            <InfoBanner tone="emerald" icon={CheckCircle2} title="Approved">
                                Approved on{' '}
                                {client.approved_at
                                    ? new Date(client.approved_at).toLocaleString()
                                    : '—'}
                                . You can now use corporate features.
                            </InfoBanner>
                        )}

                        {client.status === 'rejected' && (
                            <div className="space-y-5">
                                <InfoBanner tone="red" icon={AlertCircle} title="Rejection reason">
                                    {client.rejection_reason || 'No reason provided.'}
                                </InfoBanner>

                                <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                                    Review the reason above, update your details, and resubmit.
                                </div>

                                <div className="flex justify-end">
                                    <button
                                        className={btnPrimary}
                                        onClick={() => router.get('/client-onboarding?resubmit=1')}
                                    >
                                        <Edit3 size={16} /> Edit &amp; Resubmit
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </AppLayout>
        );
    }

    /* ──────────────────────────────────────────
       Wizard
       ────────────────────────────────────────── */

    const isResubmit = client?.status === 'rejected' && forceForm;
    const currentStep = STEPS[step - 1];

    return (
        <AppLayout>
            <Head title={isResubmit ? 'Edit & Resubmit Application' : 'Corporate Onboarding'} />

            <div className="mx-auto max-w-7xl p-4 md:p-6">
                {/* Header */}
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        {isResubmit && (
                            <button
                                className={btnSecondary}
                                onClick={() => router.get('/client-onboarding')}
                            >
                                ← Back
                            </button>
                        )}
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {isResubmit
                                    ? 'Edit & Resubmit Application'
                                    : 'Corporate Onboarding'}
                            </h1>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                Step {step} of {STEPS.length} · {currentStep.title}
                            </p>
                        </div>
                    </div>

                    {/* Save indicator */}
                    <SaveIndicator state={saveState} lastSavedAt={lastSavedAt} />
                </div>

                {isResubmit && client?.rejection_reason && (
                    <div className="mb-6">
                        <InfoBanner
                            tone="red"
                            icon={AlertCircle}
                            title="Previous rejection reason"
                        >
                            {client.rejection_reason}
                        </InfoBanner>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                    {/* ─── Sidebar ─── */}
                    <aside className="lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            {/* Progress bar */}
                            <div className="mb-5">
                                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-500 dark:text-gray-400">
                                    <span>Progress</span>
                                    <span>{Math.round((step / STEPS.length) * 100)}%</span>
                                </div>
                                <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                    <div
                                        className="h-full bg-blue-500 transition-all duration-300"
                                        style={{ width: `${(step / STEPS.length) * 100}%` }}
                                    />
                                </div>
                            </div>

                            {/* Steps */}
                            <ol className="space-y-1">
                                {STEPS.map((s) => {
                                    const Icon = s.icon;
                                    const isActive = step === s.id;
                                    const isDone = step > s.id;
                                    const canJump = s.id <= maxStepReached;

                                    return (
                                        <li key={s.id}>
                                            <button
                                                type="button"
                                                onClick={() => jumpTo(s.id)}
                                                disabled={!canJump}
                                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                                                    isActive
                                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                                        : isDone
                                                        ? 'text-gray-800 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800'
                                                        : canJump
                                                        ? 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                                                        : 'cursor-not-allowed text-gray-400 dark:text-gray-600'
                                                }`}
                                            >
                                                <span
                                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                                        isDone
                                                            ? 'bg-emerald-500 text-white'
                                                            : isActive
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                                                    }`}
                                                >
                                                    {isDone ? <Check size={14} /> : <Icon size={14} />}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate font-semibold">
                                                        {s.title}
                                                    </span>
                                                    <span className="block truncate text-[11px] text-gray-500 dark:text-gray-500">
                                                        {s.desc}
                                                    </span>
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>

                            <div className="mt-5 rounded-lg bg-blue-50 p-3 text-[11px] leading-relaxed text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                                <ShieldCheck size={14} className="mb-1 inline" /> Progress is
                                saved when you click <b>Next</b>.
                            </div>
                        </div>
                    </aside>

                    {/* ─── Form Panel ─── */}
                    <form onSubmit={submit} className="space-y-6" noValidate>
                        {/* STEP 1 — Company */}
                        {step === 1 && (
                            <FormSection
                                icon={Building2}
                                title="Company Information"
                                description="Basic legal information about your business."
                            >
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field
                                        label="Company Name"
                                        required
                                        error={err('company_name')}
                                        fieldKey="company_name"
                                        className="md:col-span-2"
                                    >
                                        <input
                                            className={`${inputBase} ${err('company_name') ? inputError : inputOk}`}
                                            value={form.company_name}
                                            onChange={(e) => set('company_name', e.target.value)}
                                            maxLength={200}
                                            placeholder="e.g. Acme Trading PLC"
                                        />
                                    </Field>

                                    <Field label="Legal Name" error={err('legal_name')} fieldKey="legal_name">
                                        <input
                                            className={`${inputBase} ${err('legal_name') ? inputError : inputOk}`}
                                            value={form.legal_name}
                                            onChange={(e) => set('legal_name', e.target.value)}
                                            maxLength={200}
                                            placeholder="As registered"
                                        />
                                    </Field>

                                    <Field
                                        label="TIN Number"
                                        required
                                        error={err('tin_number')}
                                        fieldKey="tin_number"
                                    >
                                        <input
                                            className={`${inputBase} ${err('tin_number') ? inputError : inputOk}`}
                                            value={form.tin_number}
                                            onChange={(e) =>
                                                set('tin_number', e.target.value.replace(/[^0-9]/g, ''))
                                            }
                                            maxLength={30}
                                            inputMode="numeric"
                                            placeholder="Digits only"
                                        />
                                    </Field>

                                    <Field
                                        label="Business License No."
                                        error={err('business_license_no')}
                                        fieldKey="business_license_no"
                                    >
                                        <input
                                            className={`${inputBase} ${err('business_license_no') ? inputError : inputOk}`}
                                            value={form.business_license_no}
                                            onChange={(e) => set('business_license_no', e.target.value)}
                                            maxLength={100}
                                        />
                                    </Field>

                                    <Field label="Industry" error={err('industry')} fieldKey="industry">
                                        <input
                                            className={`${inputBase} ${err('industry') ? inputError : inputOk}`}
                                            value={form.industry}
                                            onChange={(e) => set('industry', e.target.value)}
                                            maxLength={100}
                                            placeholder="e.g. Logistics"
                                        />
                                    </Field>

                                    <Field label="Company Size" error={err('company_size')} fieldKey="company_size">
                                        <select
                                            className={`${inputBase} ${err('company_size') ? inputError : inputOk}`}
                                            value={form.company_size}
                                            onChange={(e) => set('company_size', e.target.value)}
                                        >
                                            <option value="">—</option>
                                            <option value="micro">Micro (1–10)</option>
                                            <option value="small">Small (11–50)</option>
                                            <option value="medium">Medium (51–200)</option>
                                            <option value="large">Large (201–500)</option>
                                            <option value="enterprise">Enterprise (500+)</option>
                                        </select>
                                    </Field>

                                    <Field
                                        label="Established Year"
                                        error={err('established_year')}
                                        fieldKey="established_year"
                                    >
                                        <input
                                            type="number"
                                            className={`${inputBase} ${err('established_year') ? inputError : inputOk}`}
                                            value={form.established_year}
                                            onChange={(e) => set('established_year', e.target.value)}
                                            min={1800}
                                            max={new Date().getFullYear()}
                                        />
                                    </Field>

                                    <Field
                                        label="Website"
                                        error={err('website')}
                                        fieldKey="website"
                                        hint="Optional. Include https://"
                                        className="md:col-span-2"
                                    >
                                        <input
                                            className={`${inputBase} ${err('website') ? inputError : inputOk}`}
                                            value={form.website}
                                            onChange={(e) => set('website', e.target.value)}
                                            maxLength={255}
                                            placeholder="https://example.com"
                                        />
                                    </Field>
                                </div>
                            </FormSection>
                        )}

                        {/* STEP 2 — Contact */}
                        {step === 2 && (
                            <FormSection
                                icon={UserIcon}
                                title="Primary Contact"
                                description="The person we'll contact about your account."
                            >
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field
                                        label="Contact Name"
                                        required
                                        error={err('contact_name')}
                                        fieldKey="contact_name"
                                    >
                                        <input
                                            className={`${inputBase} ${err('contact_name') ? inputError : inputOk}`}
                                            value={form.contact_name}
                                            onChange={(e) => set('contact_name', e.target.value)}
                                            maxLength={120}
                                        />
                                    </Field>

                                    <Field label="Title" error={err('contact_title')} fieldKey="contact_title">
                                        <input
                                            className={`${inputBase} ${err('contact_title') ? inputError : inputOk}`}
                                            value={form.contact_title}
                                            onChange={(e) => set('contact_title', e.target.value)}
                                            maxLength={100}
                                            placeholder="e.g. Operations Manager"
                                        />
                                    </Field>

                                    <Field
                                        label="Contact Email"
                                        required
                                        error={err('contact_email')}
                                        fieldKey="contact_email"
                                    >
                                        <input
                                            type="email"
                                            className={`${inputBase} ${err('contact_email') ? inputError : inputOk}`}
                                            value={form.contact_email}
                                            onChange={(e) => set('contact_email', e.target.value)}
                                            maxLength={150}
                                        />
                                    </Field>

                                    <Field
                                        label="Contact Phone"
                                        required
                                        error={err('contact_phone')}
                                        fieldKey="contact_phone"
                                    >
                                        <input
                                            className={`${inputBase} ${err('contact_phone') ? inputError : inputOk}`}
                                            value={form.contact_phone}
                                            onChange={(e) => set('contact_phone', e.target.value)}
                                            maxLength={25}
                                            placeholder="+251 9XX XXX XXX"
                                        />
                                    </Field>

                                    <Field
                                        label="Alternate Phone"
                                        error={err('contact_alt_phone')}
                                        fieldKey="contact_alt_phone"
                                        className="md:col-span-2"
                                    >
                                        <input
                                            className={`${inputBase} ${err('contact_alt_phone') ? inputError : inputOk}`}
                                            value={form.contact_alt_phone}
                                            onChange={(e) => set('contact_alt_phone', e.target.value)}
                                            maxLength={25}
                                        />
                                    </Field>
                                </div>
                            </FormSection>
                        )}

                        {/* STEP 3 — Address */}
                        {step === 3 && (
                            <FormSection
                                icon={MapPin}
                                title="Address"
                                description="Your main office location."
                            >
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field
                                        label="Address Line"
                                        required
                                        error={err('address_line')}
                                        fieldKey="address_line"
                                        className="md:col-span-2"
                                    >
                                        <input
                                            className={`${inputBase} ${err('address_line') ? inputError : inputOk}`}
                                            value={form.address_line}
                                            onChange={(e) => set('address_line', e.target.value)}
                                            maxLength={250}
                                            placeholder="Street, building, floor"
                                        />
                                    </Field>

                                    <Field label="City" required error={err('city')} fieldKey="city">
                                        <input
                                            className={`${inputBase} ${err('city') ? inputError : inputOk}`}
                                            value={form.city}
                                            onChange={(e) => set('city', e.target.value)}
                                            maxLength={100}
                                        />
                                    </Field>

                                    <Field label="Country" required error={err('country')} fieldKey="country">
                                        <input
                                            className={`${inputBase} ${err('country') ? inputError : inputOk}`}
                                            value={form.country}
                                            onChange={(e) => set('country', e.target.value)}
                                            maxLength={100}
                                        />
                                    </Field>

                                    <Field label="Sub City" error={err('sub_city')} fieldKey="sub_city">
                                        <input
                                            className={`${inputBase} ${err('sub_city') ? inputError : inputOk}`}
                                            value={form.sub_city}
                                            onChange={(e) => set('sub_city', e.target.value)}
                                            maxLength={100}
                                        />
                                    </Field>

                                    <Field label="Woreda" error={err('woreda')} fieldKey="woreda">
                                        <input
                                            className={`${inputBase} ${err('woreda') ? inputError : inputOk}`}
                                            value={form.woreda}
                                            onChange={(e) => set('woreda', e.target.value)}
                                            maxLength={100}
                                        />
                                    </Field>
                                </div>
                            </FormSection>
                        )}

                        {/* STEP 4 — Billing */}
                        {step === 4 && (
                            <FormSection
                                icon={CreditCard}
                                title="Billing"
                                description="Optional. Skip if you'll set this up later."
                            >
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field label="Billing Email" error={err('billing_email')} fieldKey="billing_email">
                                        <input
                                            type="email"
                                            className={`${inputBase} ${err('billing_email') ? inputError : inputOk}`}
                                            value={form.billing_email}
                                            onChange={(e) => set('billing_email', e.target.value)}
                                            maxLength={150}
                                        />
                                    </Field>

                                    <Field label="Billing Phone" error={err('billing_phone')} fieldKey="billing_phone">
                                        <input
                                            className={`${inputBase} ${err('billing_phone') ? inputError : inputOk}`}
                                            value={form.billing_phone}
                                            onChange={(e) => set('billing_phone', e.target.value)}
                                            maxLength={25}
                                        />
                                    </Field>

                                    <Field
                                        label="Billing Address"
                                        error={err('billing_address')}
                                        fieldKey="billing_address"
                                        className="md:col-span-2"
                                    >
                                        <input
                                            className={`${inputBase} ${err('billing_address') ? inputError : inputOk}`}
                                            value={form.billing_address}
                                            onChange={(e) => set('billing_address', e.target.value)}
                                            maxLength={250}
                                        />
                                    </Field>

                                    <Field
                                        label="Preferred Payment"
                                        error={err('preferred_payment')}
                                        fieldKey="preferred_payment"
                                    >
                                        <select
                                            className={`${inputBase} ${err('preferred_payment') ? inputError : inputOk}`}
                                            value={form.preferred_payment}
                                            onChange={(e) => set('preferred_payment', e.target.value)}
                                        >
                                            <option value="">—</option>
                                            <option value="bank_transfer">Bank Transfer</option>
                                            <option value="telebirr">Telebirr</option>
                                            <option value="cbebirr">CBE Birr</option>
                                            <option value="cheque">Cheque</option>
                                            <option value="invoice">Invoice</option>
                                        </select>
                                    </Field>

                                    <Field label="Bank Name" error={err('bank_name')} fieldKey="bank_name">
                                        <input
                                            className={`${inputBase} ${err('bank_name') ? inputError : inputOk}`}
                                            value={form.bank_name}
                                            onChange={(e) => set('bank_name', e.target.value)}
                                            maxLength={150}
                                        />
                                    </Field>

                                    <Field
                                        label="Account Name"
                                        error={err('bank_account_name')}
                                        fieldKey="bank_account_name"
                                    >
                                        <input
                                            className={`${inputBase} ${err('bank_account_name') ? inputError : inputOk}`}
                                            value={form.bank_account_name}
                                            onChange={(e) => set('bank_account_name', e.target.value)}
                                            maxLength={150}
                                        />
                                    </Field>

                                    <Field
                                        label="Account Number"
                                        error={err('bank_account_number')}
                                        fieldKey="bank_account_number"
                                    >
                                        <input
                                            className={`${inputBase} ${err('bank_account_number') ? inputError : inputOk}`}
                                            value={form.bank_account_number}
                                            onChange={(e) => set('bank_account_number', e.target.value)}
                                            maxLength={60}
                                        />
                                    </Field>
                                </div>
                            </FormSection>
                        )}

                        {/* STEP 5 — Documents + Review */}
                        {step === 5 && (
                            <>
                                <FormSection
                                    icon={FileText}
                                    title="Documents"
                                    description="Clear scans help us approve faster."
                                >
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <FileField
                                            label="Business License"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(f) => setFiles({ ...files, license_document: f })}
                                            error={err('license_document')}
                                            value={files.license_document}
                                        />
                                        <FileField
                                            label="TIN Document"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(f) => setFiles({ ...files, tin_document: f })}
                                            error={err('tin_document')}
                                            value={files.tin_document}
                                        />
                                        <FileField
                                            label="Company Logo"
                                            accept=".jpg,.jpeg,.png,.svg,.webp"
                                            onChange={(f) => setFiles({ ...files, logo: f })}
                                            error={err('logo')}
                                            value={files.logo}
                                        />
                                    </div>
                                    {isResubmit && (
                                        <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                                            <Info size={12} />
                                            Leave a field empty to keep the previously uploaded file.
                                        </p>
                                    )}
                                </FormSection>

                                <FormSection
                                    icon={Lightbulb}
                                    title="Review"
                                    description="Confirm before submitting."
                                >
                                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                        <ReviewRow label="Company" value={form.company_name || '—'} />
                                        <ReviewRow label="TIN" value={form.tin_number || '—'} />
                                        <ReviewRow label="Contact" value={form.contact_name || '—'} />
                                        <ReviewRow label="Email" value={form.contact_email || '—'} />
                                        <ReviewRow label="Phone" value={form.contact_phone || '—'} />
                                        <ReviewRow
                                            label="Address"
                                            value={
                                                [form.address_line, form.city, form.country]
                                                    .filter(Boolean)
                                                    .join(', ') || '—'
                                            }
                                        />
                                    </div>
                                </FormSection>
                            </>
                        )}

                        {/* Navigation bar */}
                        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95">
                            <div className="flex gap-2">
                                {step > 1 && (
                                    <button
                                        type="button"
                                        className={btnSecondary}
                                        onClick={goBack}
                                        disabled={processing}
                                    >
                                        <ChevronLeft size={16} />
                                        Back
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {step < STEPS.length ? (
                                    <button
                                        type="button"
                                        className={btnPrimary}
                                        onClick={goNext}
                                        disabled={processing}
                                    >
                                        Next
                                        <ChevronRight size={16} />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        className={btnPrimary}
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                            <Save size={16} />
                                        )}
                                        {processing
                                            ? 'Submitting…'
                                            : isResubmit
                                            ? 'Resubmit Application'
                                            : 'Submit Application'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}

/* ──────────────────────────────────────────────────────────
   Sub-components
   ────────────────────────────────────────────────────────── */

function SaveIndicator({
    state,
    lastSavedAt,
}: {
    state: 'idle' | 'saving' | 'saved' | 'error';
    lastSavedAt: Date | null;
}) {
    if (state === 'saving') {
        return (
            <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <Loader2 size={14} className="animate-spin" />
                Saving…
            </span>
        );
    }
    if (state === 'saved') {
        return (
            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Cloud size={14} />
                Saved {lastSavedAt ? formatRelative(lastSavedAt) : ''}
            </span>
        );
    }
    if (state === 'error') {
        return (
            <span className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                <CloudOff size={14} />
                Save failed — retry by clicking Next
            </span>
        );
    }
    return null;
}

function formatRelative(d: Date) {
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    return `${Math.floor(diff / 60)}m ago`;
}

function FormSection({
    icon: Icon,
    title,
    description,
    children,
}: {
    icon?: React.ComponentType<{ size?: number; className?: string }>;
    title: string;
    description?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-5 border-b border-gray-100 pb-4 dark:border-gray-800">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
                    {Icon && <Icon size={18} className="text-blue-600" />}
                    {title}
                </h2>
                {description && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{description}</p>
                )}
            </div>
            {children}
        </div>
    );
}

function Field({
    label,
    required,
    error,
    hint,
    children,
    className = '',
    fieldKey,
}: {
    label: string;
    required?: boolean;
    error?: string;
    hint?: string;
    children: React.ReactNode;
    className?: string;
    fieldKey?: string;
}) {
    return (
        <div className={className} data-field={fieldKey}>
            <label className={labelCls}>
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>
            {children}
            {error ? (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle size={12} /> {error}
                </p>
            ) : hint ? (
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
            ) : null}
        </div>
    );
}

function FileField({
    label,
    accept,
    onChange,
    error,
    value,
}: {
    label: string;
    accept: string;
    onChange: (f: File | null) => void;
    error?: string;
    value: File | null;
}) {
    return (
        <div>
            <label className={labelCls}>{label}</label>
            <label
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-5 text-sm transition ${
                    error
                        ? 'border-red-400 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300'
                        : 'border-gray-300 text-gray-600 hover:border-blue-400 hover:bg-blue-50/50 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/20'
                }`}
            >
                <Upload size={16} />
                <span className="truncate">{value ? value.name : 'Choose file'}</span>
                <input
                    type="file"
                    accept={accept}
                    className="hidden"
                    onChange={(e) => onChange(e.target.files?.[0] || null)}
                />
            </label>
            {error && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle size={12} /> {error}
                </p>
            )}
        </div>
    );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
            <span className="text-gray-500 dark:text-gray-400">{label}</span>
            <span className="break-words text-right font-medium text-gray-900 dark:text-gray-100">
                {value}
            </span>
        </div>
    );
}

function InfoBanner({
    tone,
    icon: Icon,
    title,
    children,
}: {
    tone: 'amber' | 'emerald' | 'red' | 'blue';
    icon: React.ComponentType<{ size?: number; className?: string }>;
    title: string;
    children: React.ReactNode;
}) {
    const tones = {
        amber:   'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
        emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
        red:     'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200',
        blue:    'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200',
    };
    return (
        <div className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${tones[tone]}`}>
            <Icon size={16} className="mt-0.5 shrink-0" />
            <div className="min-w-0">
                <p className="font-semibold">{title}</p>
                <div className="mt-1">{children}</div>
            </div>
        </div>
    );
}