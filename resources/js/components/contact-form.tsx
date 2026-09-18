import { useForm, Link } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface FormData {
    name: string;
    email: string;
    phone: string;
    company: string;
    subject: string;
    message: string;
    agree: boolean;
}

export default function ContactForm() {
    const [submitting, setSubmitting] = useState(false);

    const { data, setData, post, processing, errors, reset, recentlySuccessful } =
        useForm<FormData>({
            name: '',
            email: '',
            phone: '',
            company: '',
            subject: '',
            message: '',
            agree: false,
        });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (!data.agree) return;

        setSubmitting(true);

        post('/contact', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setSubmitting(false);
            },
            onError: () => {
                setSubmitting(false);
            },
        });
    };

    const isProcessing = processing || submitting;

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                    label="Full Name"
                    required
                    value={data.name}
                    onChange={(v) => setData('name', v)}
                    error={errors.name}
                    placeholder="Abebe Kebede"
                />
                <Field
                    label="Email Address"
                    type="email"
                    required
                    value={data.email}
                    onChange={(v) => setData('email', v)}
                    error={errors.email}
                    placeholder="you@example.com"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                    label="Phone"
                    type="tel"
                    value={data.phone}
                    onChange={(v) => setData('phone', v)}
                    error={errors.phone}
                    placeholder="+251 9XX XXX XXX"
                />
                <Field
                    label="Company"
                    value={data.company}
                    onChange={(v) => setData('company', v)}
                    error={errors.company}
                    placeholder="Optional"
                />
            </div>

            <Field
                label="Subject"
                required
                value={data.subject}
                onChange={(v) => setData('subject', v)}
                error={errors.subject}
                placeholder="How can we help?"
            />

            <div>
                <label className="block text-sm font-semibold text-tolo-text mb-2">
                    Message <span className="text-red-500">*</span>
                </label>
                <textarea
                    rows={6}
                    value={data.message}
                    onChange={(e) => setData('message', e.target.value)}
                    placeholder="Tell us more about your inquiry..."
                    className={`w-full px-4 py-3 rounded-xl border bg-tolo-bg text-tolo-text placeholder-tolo-text-muted outline-none transition focus:border-tolo-green focus:ring-2 focus:ring-tolo-green/20 resize-y ${
                        errors.message ? 'border-red-400' : 'border-tolo-border'
                    }`}
                />
                {errors.message && (
                    <p className="mt-1.5 text-xs text-red-500">{errors.message}</p>
                )}
            </div>

            {/* Agreement checkbox */}
            <div className="flex items-start gap-3 pt-1">
                <input
                    id="agree"
                    type="checkbox"
                    checked={data.agree}
                    onChange={(e) => setData('agree', e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded border-tolo-border text-tolo-green focus:ring-tolo-green focus:ring-2 cursor-pointer accent-tolo-green"
                />
                <label
                    htmlFor="agree"
                    className="text-sm text-tolo-text-muted leading-relaxed cursor-pointer select-none"
                >
                    I agree to the{' '}
                    <Link
                        href="/legal/terms"
                        className="text-tolo-green font-semibold hover:underline underline-offset-2"
                    >
                        Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                        href="/legal/privacy"
                        className="text-tolo-green font-semibold hover:underline underline-offset-2"
                    >
                        Privacy Policy
                    </Link>
                    .
                </label>
            </div>
            {errors.agree && (
                <p className="text-xs text-red-500 -mt-2">{errors.agree}</p>
            )}

            {/* Submit button */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                    type="submit"
                    disabled={isProcessing || !data.agree}
                    title={!data.agree ? 'Please agree to the Terms and Privacy Policy to continue' : undefined}
                    className="inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition"
                >
                    {isProcessing ? (
                        <>
                            <svg
                                className="w-4 h-4 animate-spin"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    className="opacity-25"
                                />
                                <path
                                    d="M4 12a8 8 0 018-8"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <span>Sending...</span>
                        </>
                    ) : (
                        <>
                            <svg
                                className="w-4 h-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M22 2L11 13" />
                                <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                            <span>Send Message</span>
                        </>
                    )}
                </button>

                {!data.agree && !isProcessing && (
                    <span className="text-xs text-tolo-text-muted">
                        Please agree to the Terms and Privacy Policy to continue
                    </span>
                )}

                {recentlySuccessful && (
                    <span className="text-sm text-tolo-green font-semibold inline-flex items-center gap-1">
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Message sent
                    </span>
                )}
            </div>
        </form>
    );
}

/* ─── Reusable field ─── */
function Field({
    label,
    value,
    onChange,
    error,
    type = 'text',
    placeholder,
    required = false,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    type?: string;
    placeholder?: string;
    required?: boolean;
}) {
    return (
        <div>
            <label className="block text-sm font-semibold text-tolo-text mb-2">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full px-4 py-3 rounded-xl border bg-tolo-bg text-tolo-text placeholder-tolo-text-muted outline-none transition focus:border-tolo-green focus:ring-2 focus:ring-tolo-green/20 ${
                    error ? 'border-red-400' : 'border-tolo-border'
                }`}
            />
            {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
        </div>
    );
}