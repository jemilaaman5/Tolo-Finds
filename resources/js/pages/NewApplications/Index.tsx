import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import {
    Check, ChevronLeft, ChevronRight, Info, Upload, Trash2,
    User, IdCard, Briefcase, MapPin, DollarSign, CreditCard, FileCheck,
    ShieldCheck, AlertTriangle,
} from 'lucide-react';
import Swal from 'sweetalert2';

/* ─────────────────────────────────────────────────────────── */

interface Service {
    id: number;
    title: string;
    slug: string;
    price: number | null;
    price_type: string | null;
}

interface Category {
    id: number;
    name: string;
    slug: string;
    services: Service[];
}

interface Document {
    id: number;
    type: string;
    original_name: string;
    status: 'pending' | 'approved' | 'rejected';
    size: number;
}

interface ProviderData {
    id: number;
    status: string;
    rejection_reason: string | null;
    submitted_at: string | null;
    approved_at: string | null;

    id_type: string | null;
    id_number: string | null;
    date_of_birth: string | null;
    gender: string | null;
    address_line: string | null;
    sub_city: string | null;
    woreda: string | null;
    city: string;
    service_id: number | null;
    years_of_experience: string | null;
    bio: string | null;
    languages_spoken: string[];
    tools_available: boolean;
    travel_ready: boolean;
    pricing_model: string | null;
    hourly_rate: number | null;
    minimum_job_price: number | null;
    service_radius_km: number;
    working_days: string[];
    working_hours_start: string | null;
    working_hours_end: string | null;
    accepts_instant_bookings: boolean;
    max_jobs_per_day: number;
    documents: Document[];
    payment_method: {
        method: string;
        account_name: string;
        account_number: string;
        bank_name: string | null;
    } | null;
    consents: Record<string, boolean>;
}

interface AuthUser {
    id: number;
    name: string;
    email: string;
}

// 🗺️ Structured: city name → array of sub-cities
type Locations = Record<string, string[]>;

interface Props {
    provider: ProviderData;
    services: Category[];
    locations: Locations;   // 👈 replaces cities + subCities
    authUser: AuthUser;     // 👈 for auto-fill
    resumeStep: number;
    status: string;
}

/* ─────────────────────────────────────────────────────────── */

const STEPS = [
    { id: 1, title: 'Account',      icon: User },
    { id: 2, title: 'Identity',     icon: IdCard },
    { id: 3, title: 'Service',      icon: Briefcase },
    { id: 4, title: 'Area & Hours', icon: MapPin },
    { id: 5, title: 'Pricing',      icon: DollarSign },
    { id: 6, title: 'Payment',      icon: CreditCard },
    { id: 7, title: 'Review',       icon: FileCheck },
];

function toastSaved(step: number) {
    Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `Step ${step} saved`,
        showConfirmButton: false,
        timer: 1600,
        timerProgressBar: true,
    });
}

function toastError(text?: string) {
    Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Could not save',
        text: text ?? 'Please check the form and try again.',
        showConfirmButton: false,
        timer: 3500,
    });
}

function escapeHtml(s: string) {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/* ─────────────────────────────────────────────────────────── */

export default function NewApplicationIndex({
    provider,
    services,
    locations,
    authUser,
    resumeStep,
    status,
}: Props) {
    const [step, setStep] = useState(resumeStep);

    const isSubmitted = status === 'under_review' || status === 'approved';
    const isApproved  = status === 'approved';
    const isRejected  = status === 'rejected';

    useEffect(() => {
        if (isRejected && provider.rejection_reason) {
            Swal.fire({
                icon: 'error',
                title: 'Your application was rejected',
                html: `
                    <p style="text-align:left; font-size:14px; margin-bottom:12px;">
                        Please review the reason below, make the requested changes, and resubmit.
                    </p>
                    <div style="text-align:left; background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:12px; font-size:13px; color:#7f1d1d;">
                        <b>Reviewer's note:</b><br/>
                        <span style="white-space:pre-wrap;">${escapeHtml(provider.rejection_reason)}</span>
                    </div>
                `,
                confirmButtonText: 'I understand',
                confirmButtonColor: '#dc2626',
                allowOutsideClick: false,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AppLayout breadcrumbs={[{ title: 'Provider Application', href: '/new-applications' }]}>
            <Head title="Provider Application" />

            <div className="mx-auto max-w-7xl p-4 md:p-6">
                {isApproved && (
                    <div className="mb-6 rounded-xl border border-green-300 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/40">
                        <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                            Your application has been approved.
                        </p>
                        <p className="mt-1 text-sm text-green-700/80 dark:text-green-400/80">
                            You can now receive bookings on TOLO Finds.
                        </p>
                    </div>
                )}

                {status === 'under_review' && (
                    <div className="mb-6 rounded-xl border border-blue-300 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
                        <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                            Your application is under review.
                        </p>
                        <p className="mt-1 text-sm text-blue-700/80 dark:text-blue-400/80">
                            Our team will review it within 24–48 hours. You'll receive an email once a decision is made.
                        </p>
                    </div>
                )}

                {isRejected && (
                    <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/40">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                                    Your application was rejected
                                </p>
                                <p className="mt-1 text-sm text-red-700/80 dark:text-red-400/80">
                                    Please review the reason below, make the requested changes, and resubmit.
                                </p>

                                {provider.rejection_reason ? (
                                    <div className="mt-3 rounded-lg border border-red-200 bg-white p-4 dark:border-red-900 dark:bg-red-950/60">
                                        <p className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                            Reviewer's note
                                        </p>
                                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-red-900 dark:text-red-100">
                                            {provider.rejection_reason}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs italic text-red-600/80 dark:text-red-400/80">
                                        (No specific reason was provided. Please contact support.)
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── 3-column layout: Guide | Steps | Form ─── */}
                <div className="grid gap-6 lg:grid-cols-[260px_240px_1fr]">
                    {/* ─── Column 1: How-to guide ─── */}
                    <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-2xl border border-border bg-card p-5">
                            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-primary">
                                📋 How to fill this form
                            </h3>
                            <ol className="space-y-3 text-xs leading-relaxed text-muted-foreground">
                                <li>
                                    <strong className="text-foreground">Step 1 – Account:</strong>{' '}
                                    Confirm your display name exactly as it appears on your ID.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 2 – Identity:</strong>{' '}
                                    Upload clear photos of your ID (front &amp; back) and a selfie holding the ID.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 3 – Service:</strong>{' '}
                                    Pick <em>one</em> category and <em>one</em> service. You can add more after approval.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 4 – Area &amp; Hours:</strong>{' '}
                                    Set how far you'll travel and your working days.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 5 – Pricing:</strong>{' '}
                                    Choose hourly, per-job, or quote-only.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 6 – Payment:</strong>{' '}
                                    Use an account in your own name.
                                </li>
                                <li>
                                    <strong className="text-foreground">Step 7 – Review:</strong>{' '}
                                    Read carefully and accept all terms.
                                </li>
                            </ol>
                            <div className="mt-4 rounded-lg bg-primary/5 p-3 text-[11px] text-primary">
                                ⏱️ Review takes 24–48 hours. You'll get an email once approved.
                            </div>
                        </div>
                    </aside>

                    {/* ─── Column 2: Progress steps ─── */}
                    <aside className="lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-2xl border border-border bg-card p-5">
                            <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Step {step} of {STEPS.length}
                            </div>

                            <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-border">
                                <div
                                    className="h-full bg-primary transition-all duration-300"
                                    style={{ width: `${(step / STEPS.length) * 100}%` }}
                                />
                            </div>

                            <ol className="space-y-1">
                                {STEPS.map((s) => {
                                    const Icon = s.icon;
                                    const active = step === s.id;
                                    const done = step > s.id || isSubmitted;
                                    return (
                                        <li key={s.id}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    !isSubmitted && s.id <= step && setStep(s.id)
                                                }
                                                disabled={s.id > step || isSubmitted}
                                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                                                    active
                                                        ? 'bg-primary/10 text-primary'
                                                        : done
                                                          ? 'text-foreground hover:bg-accent'
                                                          : 'cursor-not-allowed text-muted-foreground'
                                                }`}
                                            >
                                                <span
                                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                                        done || active
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-border text-muted-foreground'
                                                    }`}
                                                >
                                                    {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                                                </span>
                                                <span>{s.title}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>

                            <div className="mt-6 flex items-start gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                <span>Your data is encrypted and reviewed only by authorized staff.</span>
                            </div>
                        </div>
                    </aside>

                    {/* ─── Column 3: Form panel ─── */}
                    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                        <header className="mb-6">
                            <h2 className="text-2xl font-extrabold">{STEPS[step - 1].title}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{stepDescription(step)}</p>
                        </header>

                        {step === 1 && (
                            <StepAccount
                                authUser={authUser}
                                onSaved={() => setStep(2)}
                                readOnly={isSubmitted}
                            />
                        )}
                        {step === 2 && (
                            <StepIdentity
                                provider={provider}
                                locations={locations}
                                onSaved={() => setStep(3)}
                                onBack={() => setStep(1)}
                                readOnly={isSubmitted}
                            />
                        )}
                        {step === 3 && (
                            <StepService
                                provider={provider}
                                categories={services}
                                onSaved={() => setStep(4)}
                                onBack={() => setStep(2)}
                                readOnly={isSubmitted}
                            />
                        )}
                        {step === 4 && (
                            <StepArea provider={provider} onSaved={() => setStep(5)} onBack={() => setStep(3)} readOnly={isSubmitted} />
                        )}
                        {step === 5 && (
                            <StepPricing provider={provider} onSaved={() => setStep(6)} onBack={() => setStep(4)} readOnly={isSubmitted} />
                        )}
                        {step === 6 && (
                            <StepPayment provider={provider} onSaved={() => setStep(7)} onBack={() => setStep(5)} readOnly={isSubmitted} />
                        )}
                        {step === 7 && (
                            <StepReview provider={provider} onBack={() => setStep(6)} isSubmitted={isSubmitted} />
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

/* ══════════════════════════════════════════════════════════════
   STEP COMPONENTS
   ══════════════════════════════════════════════════════════════ */

function StepAccount({ onSaved, readOnly, authUser }: any) {
    const { data, setData, post, processing, errors } = useForm({
        step: 1,
        full_name: authUser?.name ?? '',
    });

    // 👇 If authUser changes (e.g. after refresh), keep the field in sync
    useEffect(() => {
        if (authUser?.name && !data.full_name) {
            setData('full_name', authUser.name);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authUser]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(1); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <InfoBanner>
                Your name must match your ID. It will be visible to customers on your profile.
            </InfoBanner>

            <Field label="Full Name (as it will appear to customers)" required error={errors.full_name}>
                <input
                    type="text"
                    value={data.full_name}
                    onChange={(e) => setData('full_name', e.target.value)}
                    className="input-base"
                    placeholder="Abebe Kebede"
                    disabled={readOnly}
                />
            </Field>

            <StepActions onBack={null} processing={processing} readOnly={readOnly} nextLabel="Continue" />
        </form>
    );
}

function StepIdentity({ provider, locations, onSaved, onBack, readOnly }: any) {
    const cityNames = Object.keys(locations);

    const { data, setData, post, processing, errors } = useForm({
        step: 2,
        id_type: provider.id_type ?? '',
        id_number: provider.id_number ?? '',
        date_of_birth: provider.date_of_birth ?? '',
        gender: provider.gender ?? '',
        address_line: provider.address_line ?? '',
        sub_city: provider.sub_city ?? '',
        woreda: provider.woreda ?? '',
        city: provider.city ?? cityNames[0] ?? 'Addis Ababa',
    });

    // 🗺️ When city changes, reset sub_city if it's not in the new list
    const availableSubCities: string[] = locations[data.city] ?? [];
    useEffect(() => {
        if (data.sub_city && !availableSubCities.includes(data.sub_city)) {
            setData('sub_city', '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.city]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(2); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <InfoBanner>
                We verify every provider. Your ID is only used for verification and never shown publicly.
            </InfoBanner>

            <Field label="ID Type" required error={errors.id_type}>
                <select value={data.id_type} onChange={(e) => setData('id_type', e.target.value)} className="input-base" disabled={readOnly}>
                    <option value="">Choose ID type…</option>
                    <option value="kebele">Kebele ID (Fayda / Resident)</option>
                    <option value="passport">Passport</option>
                    <option value="drivers_license">Driver's License</option>
                    <option value="residence_permit">Residence Permit</option>
                </select>
            </Field>

            <Field label="ID Number" required error={errors.id_number}>
                <input type="text" value={data.id_number} onChange={(e) => setData('id_number', e.target.value)} className="input-base" disabled={readOnly} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date of Birth" required error={errors.date_of_birth}>
                    <input type="date" value={data.date_of_birth} onChange={(e) => setData('date_of_birth', e.target.value)} className="input-base" disabled={readOnly} />
                </Field>
                <Field label="Gender" error={errors.gender}>
                    <select value={data.gender} onChange={(e) => setData('gender', e.target.value)} className="input-base" disabled={readOnly}>
                        <option value="">Prefer not to say</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                    </select>
                </Field>
            </div>

            <Field label="Street Address" required error={errors.address_line}>
                <input type="text" value={data.address_line} onChange={(e) => setData('address_line', e.target.value)} className="input-base" disabled={readOnly} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="City" required error={errors.city}>
                    <select value={data.city} onChange={(e) => setData('city', e.target.value)} className="input-base" disabled={readOnly}>
                        {cityNames.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </Field>
                <Field label="Sub-City" required error={errors.sub_city}>
                    <select value={data.sub_city} onChange={(e) => setData('sub_city', e.target.value)} className="input-base" disabled={readOnly}>
                        <option value="">Choose…</option>
                        {availableSubCities.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                </Field>
                <Field label="Woreda" required error={errors.woreda}>
                    <input type="text" value={data.woreda} onChange={(e) => setData('woreda', e.target.value)} className="input-base" disabled={readOnly} />
                </Field>
            </div>

            <DocumentUploader type="id_front" label="ID Front" documents={provider.documents} readOnly={readOnly} />
            <DocumentUploader type="id_back" label="ID Back" documents={provider.documents} readOnly={readOnly} />
            <DocumentUploader type="selfie_with_id" label="Selfie holding your ID" documents={provider.documents} readOnly={readOnly} />

            <StepActions onBack={onBack} processing={processing} readOnly={readOnly} />
        </form>
    );
}

function StepService({ provider, categories, onSaved, onBack, readOnly }: any) {
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

    const { data, setData, post, processing, errors } = useForm({
        step: 3,
        service_id: provider.service_id ?? '',
        years_of_experience: provider.years_of_experience ?? '',
        bio: provider.bio ?? '',
        languages_spoken: provider.languages_spoken ?? [],
        tools_available: provider.tools_available ?? false,
        travel_ready: provider.travel_ready ?? false,
    });

    const filteredServices = useMemo(() => {
        if (!selectedCategory) return [];
        return categories.find((c: Category) => c.id === selectedCategory)?.services ?? [];
    }, [selectedCategory, categories]);

    const toggleLang = (lang: string) => {
        const next = data.languages_spoken.includes(lang)
            ? data.languages_spoken.filter((l: string) => l !== lang)
            : [...data.languages_spoken, lang];
        setData('languages_spoken', next);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(3); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <Field label="Service Category" required error={errors.service_id}>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {categories.map((cat: Category) => {
                        const selected = selectedCategory === cat.id;
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => { setSelectedCategory(cat.id); setData('service_id', ''); }}
                                className={`rounded-xl border p-3 text-left transition ${selected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary'}`}
                                disabled={readOnly}
                            >
                                <div className={`text-sm font-semibold ${selected ? 'text-primary' : 'text-foreground'}`}>{cat.name}</div>
                                <div className="mt-1 text-xs text-muted-foreground">{cat.services.length} services</div>
                            </button>
                        );
                    })}
                </div>
            </Field>

            {selectedCategory && (
                <Field label="Choose the ONE service you provide" required error={errors.service_id}>
                    <select value={data.service_id} onChange={(e) => setData('service_id', e.target.value)} className="input-base" disabled={readOnly}>
                        <option value="">Choose service…</option>
                        {filteredServices.map((s: Service) => (
                            <option key={s.id} value={s.id}>{s.title}{s.price ? ` — ${s.price} ETB` : ''}</option>
                        ))}
                    </select>
                </Field>
            )}

            <Field label="Years of Experience" required error={errors.years_of_experience}>
                <select value={data.years_of_experience} onChange={(e) => setData('years_of_experience', e.target.value)} className="input-base" disabled={readOnly}>
                    <option value="">Choose…</option>
                    <option value="less1">Less than 1 year</option>
                    <option value="1-2">1–2 years</option>
                    <option value="3-5">3–5 years</option>
                    <option value="5-10">5–10 years</option>
                    <option value="10+">More than 10 years</option>
                </select>
            </Field>

            <Field label="Short Bio" required error={errors.bio} hint="Minimum 30 characters. Customers see this on your profile.">
                <textarea rows={5} value={data.bio} onChange={(e) => setData('bio', e.target.value)} className="input-base resize-y" placeholder="Tell customers about your skills, experience, and what makes your service stand out." disabled={readOnly} />
            </Field>

            <Field label="Languages You Speak" required error={errors.languages_spoken}>
                <div className="flex flex-wrap gap-2">
                    {['Amharic', 'English', 'Oromo', 'Tigrinya', 'Somali', 'Arabic', 'French'].map((lang) => {
                        const selected = data.languages_spoken.includes(lang);
                        return (
                            <button key={lang} type="button" onClick={() => toggleLang(lang)} className={`rounded-lg border px-3 py-1.5 text-sm transition ${selected ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`} disabled={readOnly}>
                                {lang}
                            </button>
                        );
                    })}
                </div>
            </Field>

            <div className="space-y-3">
                <ToggleRow label="I bring my own tools and equipment" checked={data.tools_available} onChange={(v: boolean) => setData('tools_available', v)} disabled={readOnly} />
                <ToggleRow label="I can travel outside my sub-city" checked={data.travel_ready} onChange={(v: boolean) => setData('travel_ready', v)} disabled={readOnly} />
            </div>

            <StepActions onBack={onBack} processing={processing} readOnly={readOnly} />
        </form>
    );
}

function StepArea({ provider, onSaved, onBack, readOnly }: any) {
    const { data, setData, post, processing, errors } = useForm({
        step: 4,
        service_radius_km: provider.service_radius_km ?? 10,
        working_days: provider.working_days ?? [],
        working_hours_start: provider.working_hours_start?.slice(0, 5) ?? '08:00',
        working_hours_end: provider.working_hours_end?.slice(0, 5) ?? '18:00',
        accepts_instant_bookings: provider.accepts_instant_bookings ?? true,
        max_jobs_per_day: provider.max_jobs_per_day ?? 5,
    });

    const toggleDay = (day: string) => {
        const next = data.working_days.includes(day)
            ? data.working_days.filter((d: string) => d !== day)
            : [...data.working_days, day];
        setData('working_days', next);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(4); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <Field label="Service Radius (km)" required error={errors.service_radius_km} hint="How far are you willing to travel?">
                <input type="number" min={1} max={100} value={data.service_radius_km} onChange={(e) => setData('service_radius_km', Number(e.target.value))} className="input-base" disabled={readOnly} />
            </Field>

            <Field label="Working Days" required error={errors.working_days}>
                <div className="flex flex-wrap gap-2">
                    {[['mon','Mon'],['tue','Tue'],['wed','Wed'],['thu','Thu'],['fri','Fri'],['sat','Sat'],['sun','Sun']].map(([value, label]) => {
                        const selected = data.working_days.includes(value);
                        return (
                            <button key={value} type="button" onClick={() => toggleDay(value)} className={`h-16 w-16 rounded-xl border text-sm font-semibold transition ${selected ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`} disabled={readOnly}>
                                {label}
                            </button>
                        );
                    })}
                </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Start Time" required error={errors.working_hours_start}>
                    <input type="time" value={data.working_hours_start} onChange={(e) => setData('working_hours_start', e.target.value)} className="input-base" disabled={readOnly} />
                </Field>
                <Field label="End Time" required error={errors.working_hours_end}>
                    <input type="time" value={data.working_hours_end} onChange={(e) => setData('working_hours_end', e.target.value)} className="input-base" disabled={readOnly} />
                </Field>
            </div>

            <Field label="Maximum jobs per day" error={errors.max_jobs_per_day}>
                <input type="number" min={1} max={20} value={data.max_jobs_per_day} onChange={(e) => setData('max_jobs_per_day', Number(e.target.value))} className="input-base" disabled={readOnly} />
            </Field>

            <ToggleRow label="Accept instant bookings (45-second dispatch)" checked={data.accepts_instant_bookings} onChange={(v: boolean) => setData('accepts_instant_bookings', v)} disabled={readOnly} />

            <StepActions onBack={onBack} processing={processing} readOnly={readOnly} />
        </form>
    );
}

function StepPricing({ provider, onSaved, onBack, readOnly }: any) {
    const { data, setData, post, processing, errors } = useForm({
        step: 5,
        pricing_model: provider.pricing_model ?? '',
        hourly_rate: provider.hourly_rate ?? '',
        minimum_job_price: provider.minimum_job_price ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(5); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    const models = [
        { value: 'hourly', label: 'Hourly Rate', desc: 'Charge per hour of work.' },
        { value: 'per-job', label: 'Per Job', desc: 'Fixed starting price per job.' },
        { value: 'quote', label: 'Quote on Request', desc: 'Discuss price with each customer.' },
    ];

    return (
        <form onSubmit={submit} className="space-y-5">
            <Field label="Pricing Model" required error={errors.pricing_model}>
                <div className="grid gap-3 sm:grid-cols-3">
                    {models.map((m) => {
                        const selected = data.pricing_model === m.value;
                        return (
                            <button key={m.value} type="button" onClick={() => setData('pricing_model', m.value)} className={`rounded-xl border p-4 text-left transition ${selected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary'}`} disabled={readOnly}>
                                <div className={`text-sm font-bold ${selected ? 'text-primary' : 'text-foreground'}`}>{m.label}</div>
                                <div className="mt-1 text-xs text-muted-foreground">{m.desc}</div>
                            </button>
                        );
                    })}
                </div>
            </Field>

            {data.pricing_model === 'hourly' && (
                <Field label="Hourly Rate (ETB)" required error={errors.hourly_rate}>
                    <input type="number" min={50} max={5000} value={data.hourly_rate} onChange={(e) => setData('hourly_rate', Number(e.target.value))} className="input-base" disabled={readOnly} />
                </Field>
            )}

            {data.pricing_model === 'per-job' && (
                <Field label="Starting Price (ETB)" required error={errors.minimum_job_price}>
                    <input type="number" min={100} value={data.minimum_job_price} onChange={(e) => setData('minimum_job_price', Number(e.target.value))} className="input-base" disabled={readOnly} />
                </Field>
            )}

            <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
                TOLO Finds charges a 10% commission per completed booking. Final rates are always shown to customers before they confirm.
            </div>

            <StepActions onBack={onBack} processing={processing} readOnly={readOnly} />
        </form>
    );
}

function StepPayment({ provider, onSaved, onBack, readOnly }: any) {
    const { data, setData, post, processing, errors } = useForm({
        step: 6,
        payment_method: provider.payment_method?.method ?? '',
        payment_account_name: provider.payment_method?.account_name ?? '',
        payment_account_number: provider.payment_method?.account_number ?? '',
        bank_name: provider.payment_method?.bank_name ?? '',
        tin_number: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/new-applications/step', {
            onSuccess: () => { toastSaved(6); onSaved(); },
            onError: (errs: Record<string, string>) => toastError(Object.values(errs)[0]),
        });
    };

    const methods = [
        { value: 'telebirr', label: 'Telebirr' },
        { value: 'cbebirr', label: 'CBE Birr' },
        { value: 'mpesa', label: 'M-Pesa' },
        { value: 'bank', label: 'Bank Account' },
    ];

    return (
        <form onSubmit={submit} className="space-y-5">
            <InfoBanner>
                Earnings from completed bookings are released to this account. You can change it later from your dashboard.
            </InfoBanner>

            <Field label="Payment Method" required error={errors.payment_method}>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {methods.map((m) => {
                        const selected = data.payment_method === m.value;
                        return (
                            <button key={m.value} type="button" onClick={() => setData('payment_method', m.value)} className={`rounded-xl border p-4 text-center text-sm font-semibold transition ${selected ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary'}`} disabled={readOnly}>
                                {m.label}
                            </button>
                        );
                    })}
                </div>
            </Field>

            <Field label="Account Holder Name" required error={errors.payment_account_name}>
                <input type="text" value={data.payment_account_name} onChange={(e) => setData('payment_account_name', e.target.value)} className="input-base" disabled={readOnly} />
            </Field>

            <Field label="Account Number / Phone" required error={errors.payment_account_number}>
                <input type="text" value={data.payment_account_number} onChange={(e) => setData('payment_account_number', e.target.value)} className="input-base" disabled={readOnly} />
            </Field>

            {data.payment_method === 'bank' && (
                <Field label="Bank Name" required error={errors.bank_name}>
                    <input type="text" value={data.bank_name} onChange={(e) => setData('bank_name', e.target.value)} className="input-base" placeholder="e.g. Commercial Bank of Ethiopia" disabled={readOnly} />
                </Field>
            )}

            <Field label="TIN Number (optional)" error={errors.tin_number}>
                <input type="text" value={data.tin_number} onChange={(e) => setData('tin_number', e.target.value)} className="input-base" disabled={readOnly} />
            </Field>

            <StepActions onBack={onBack} processing={processing} readOnly={readOnly} />
        </form>
    );
}

function StepReview({ provider, onBack, isSubmitted }: any) {
    const [submitting, setSubmitting] = useState(false);

    const confirmAndSubmit = async () => {
        const result = await Swal.fire({
            title: 'Before you submit',
            html: `
                <div style="text-align:left; font-size:13px; line-height:1.5;">
                    <p style="margin-bottom:12px; color:#4b5563;">
                        Please review and accept the following terms to continue:
                    </p>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="accept_terms" style="margin-top:3px; width:16px; height:16px;">
                        <span>I accept the <b>Terms of Service</b>.</span>
                    </label>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="accept_privacy" style="margin-top:3px; width:16px; height:16px;">
                        <span>I accept the <b>Privacy Policy</b>.</span>
                    </label>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="accept_guidelines" style="margin-top:3px; width:16px; height:16px;">
                        <span>I accept the <b>Provider Guidelines</b>.</span>
                    </label>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="accept_commission" style="margin-top:3px; width:16px; height:16px;">
                        <span>I accept the <b>10% commission</b> on completed bookings.</span>
                    </label>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="accept_wallet_threshold" style="margin-top:3px; width:16px; height:16px;">
                        <span>I accept the <b>Wallet Threshold</b> policy.</span>
                    </label>
                    <label style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="background_check_consent" style="margin-top:3px; width:16px; height:16px;">
                        <span>I consent to a <b>background check</b>.</span>
                    </label>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Submit application',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#16a34a',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
            preConfirm: () => {
                const ids = ['accept_terms','accept_privacy','accept_guidelines','accept_commission','accept_wallet_threshold','background_check_consent'];
                for (const id of ids) {
                    const el = document.getElementById(id) as HTMLInputElement | null;
                    if (!el?.checked) {
                        Swal.showValidationMessage('You must accept all terms before submitting.');
                        return false;
                    }
                }
                return true;
            },
        });

        if (!result.isConfirmed) return;

        setSubmitting(true);

        router.post(
            '/new-applications/step',
            {
                step: 7,
                accept_terms: true,
                accept_privacy: true,
                accept_guidelines: true,
                accept_commission: true,
                accept_wallet_threshold: true,
                background_check_consent: true,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    router.post(
                        '/new-applications/submit',
                        {},
                        {
                            onSuccess: () => {
                                Swal.fire({
                                    icon: 'success',
                                    title: 'Application submitted!',
                                    text: "We'll review it within 24–48 hours and notify you by email.",
                                    confirmButtonText: 'Got it',
                                    confirmButtonColor: '#16a34a',
                                });
                            },
                            onError: (errs: Record<string, string>) => {
                                const first = Object.values(errs)[0];
                                Swal.fire({
                                    icon: 'error',
                                    title: 'Submission failed',
                                    text: first ?? 'Please complete all required sections before submitting.',
                                });
                                setSubmitting(false);
                            },
                        },
                    );
                },
                onError: (errs: Record<string, string>) => {
                    const first = Object.values(errs)[0];
                    Swal.fire({
                        icon: 'error',
                        title: 'Could not save consents',
                        text: first ?? 'Please try again.',
                    });
                    setSubmitting(false);
                },
            },
        );
    };

    return (
        <div className="space-y-5">
            <InfoBanner>
                Review your information. Click <strong>Back</strong> to fix anything. Once submitted, you cannot edit until review is complete.
            </InfoBanner>

            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                <ReviewSection title="Identity">
                    <Row label="ID Type" value={provider.id_type} />
                    <Row label="ID Number" value={provider.id_number} />
                    <Row label="Date of Birth" value={provider.date_of_birth} />
                    <Row label="Address" value={`${provider.address_line}, ${provider.sub_city}, ${provider.woreda}`} />
                    <Row label="City" value={provider.city} />
                    <Row label="Documents" value={`${provider.documents.length} uploaded`} />
                </ReviewSection>

                <ReviewSection title="Service">
                    <Row label="Service ID" value={provider.service_id} />
                    <Row label="Experience" value={provider.years_of_experience} />
                    <Row label="Languages" value={provider.languages_spoken?.join(', ')} />
                </ReviewSection>

                <ReviewSection title="Area & Hours">
                    <Row label="Radius" value={`${provider.service_radius_km} km`} />
                    <Row label="Days" value={provider.working_days?.join(', ')} />
                    <Row label="Hours" value={`${provider.working_hours_start} – ${provider.working_hours_end}`} />
                </ReviewSection>

                <ReviewSection title="Pricing">
                    <Row label="Model" value={provider.pricing_model} />
                    {provider.hourly_rate && <Row label="Hourly Rate" value={`${provider.hourly_rate} ETB`} />}
                    {provider.minimum_job_price && <Row label="Starting Price" value={`${provider.minimum_job_price} ETB`} />}
                </ReviewSection>

                <ReviewSection title="Payment">
                    <Row label="Method" value={provider.payment_method?.method} />
                    <Row label="Account Name" value={provider.payment_method?.account_name} />
                    <Row label="Account Number" value={provider.payment_method?.account_number} />
                </ReviewSection>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-accent"
                >
                    <ChevronLeft className="h-4 w-4" /> Back
                </button>

                {!isSubmitted && (
                    <button
                        type="button"
                        onClick={confirmAndSubmit}
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
                    >
                        {submitting ? 'Submitting…' : 'Submit Application'}{' '}
                        <ChevronRight className="h-4 w-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   SHARED UI COMPONENTS
   ══════════════════════════════════════════════════════════════ */

function Field({ label, required, error, hint, children }: any) {
    return (
        <label className="block">
            <span className="text-sm font-medium text-foreground">
                {label}
                {required && <span className="ml-0.5 text-red-500">*</span>}
            </span>
            {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
            <div className="mt-1.5">{children}</div>
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
        </label>
    );
}

function InfoBanner({ children }: any) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p className="text-sm leading-relaxed text-foreground">{children}</p>
        </div>
    );
}

function ToggleRow({ label, checked, onChange, disabled }: any) {
    return (
        <div className="flex items-center justify-between gap-4 border-t border-border py-3">
            <span className="text-sm text-foreground">{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => !disabled && onChange(!checked)}
                disabled={disabled}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-primary' : 'bg-border'} ${disabled ? 'opacity-60' : ''}`}
            >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
            </button>
        </div>
    );
}

function StepActions({ onBack, processing, readOnly, nextLabel = 'Continue' }: any) {
    return (
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-6">
            {onBack ? (
                <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-accent">
                    <ChevronLeft className="h-4 w-4" /> Back
                </button>
            ) : (
                <span />
            )}

            {!readOnly && (
                <button type="submit" disabled={processing} className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60">
                    {processing ? 'Saving…' : nextLabel} <ChevronRight className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}

function ReviewSection({ title, children }: any) {
    return (
        <div className="p-5">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</div>
            <div className="space-y-1">{children}</div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string | number | null | undefined }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2 text-sm">
            <span className="shrink-0 text-muted-foreground">{label}</span>
            <span className="break-words text-right text-foreground">{value ?? '—'}</span>
        </div>
    );
}

function DocumentUploader({ type, label, documents, readOnly }: any) {
    const existing = documents.find((d: Document) => d.type === type);
    const inputId = `doc-${type}`;

    const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('type', type);
        formData.append('file', file);

        router.post('/new-applications/documents', formData, {
            forceFormData: true,
            onSuccess: () => {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Document uploaded',
                    showConfirmButton: false,
                    timer: 1800,
                    timerProgressBar: true,
                });
            },
            onError: (errs: Record<string, string>) => {
                const first = Object.values(errs)[0];
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'error',
                    title: 'Upload failed',
                    text: first ?? 'Please check the file and try again.',
                    showConfirmButton: false,
                    timer: 3500,
                });
            },
        });

        e.target.value = '';
    };

    const onDelete = async () => {
        if (!existing) return;

        const result = await Swal.fire({
            title: 'Delete this document?',
            text: "You'll need to upload it again to keep your application complete.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#6b7280',
            reverseButtons: true,
            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        router.delete(`/new-applications/documents/${existing.id}`, {
            onSuccess: () => {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Document removed',
                    showConfirmButton: false,
                    timer: 1800,
                    timerProgressBar: true,
                });
            },
        });
    };

    return (
        <div>
            <div className="mb-1.5 text-sm font-medium text-foreground">{label}</div>
            {existing ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <Check className="h-5 w-5 shrink-0 text-primary" />
                        <div className="min-w-0">
                            <div className="truncate text-sm">{existing.original_name}</div>
                            <div className="text-xs text-muted-foreground">
                                {existing.status === 'pending' && 'Pending review'}
                                {existing.status === 'approved' && 'Approved'}
                                {existing.status === 'rejected' && 'Rejected'}
                            </div>
                        </div>
                    </div>
                    {!readOnly && (
                        <button type="button" onClick={onDelete} className="rounded-lg p-2 text-muted-foreground transition hover:bg-background hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                        </button>
                    )}
                </div>
            ) : (
                <label htmlFor={inputId} className={`block rounded-xl border-2 border-dashed border-border p-6 text-center ${readOnly ? 'opacity-60' : 'cursor-pointer hover:border-primary'}`}>
                    <Upload className="mx-auto mb-2 h-8 w-8 text-primary" />
                    <div className="text-sm text-foreground">Click to upload</div>
                    <div className="mt-1 text-xs text-muted-foreground">JPG, PNG, WEBP, or PDF · Max 5MB</div>
                    <input id={inputId} type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} disabled={readOnly} />
                </label>
            )}
        </div>
    );
}

/* ─── Helpers ─── */

function stepDescription(step: number): string {
    return (
        {
            1: 'Confirm your display name.',
            2: 'Verify your identity for customer trust.',
            3: 'Choose the ONE service you provide.',
            4: 'Tell us where and when you work.',
            5: 'Set your pricing.',
            6: 'Where should we send your earnings?',
            7: 'Final review before submitting.',
        }[step] ?? ''
    );
}