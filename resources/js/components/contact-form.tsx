import { FormEvent, useState } from 'react';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface FormState {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

const SUBJECTS = [
  'General Inquiry',
  'Support / Issue with Booking',
  'Provider Onboarding',
  'Corporate & Partnerships',
  'Report an Issue',
  'Press & Media',
  'Other',
];

export default function ContactForm() {
  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const update = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) e.name = 'Please enter your name.';
    if (!form.email.trim()) {
      e.email = 'Please enter your email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Please enter a valid email address.';
    }
    if (!form.subject) e.subject = 'Please choose a subject.';
    if (!form.message.trim()) e.message = 'Please write a message.';
    else if (form.message.trim().length < 10) {
      e.message = 'Message must be at least 10 characters.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;

    setStatus('submitting');
    try {
      // TODO: wire to a Laravel route, e.g.:
      // await fetch('/api/contact', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': getCsrf() },
      //   body: JSON.stringify(form),
      // });
      await new Promise((r) => setTimeout(r, 800)); // simulated
      setStatus('success');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch {
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div className="bg-tolo-green-light border border-tolo-green rounded-2xl p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-tolo-green mx-auto mb-4" />
        <h3 className="font-bold text-tolo-text text-lg">Message sent!</h3>
        <p className="mt-2 text-sm text-tolo-text-muted">
          Thanks for reaching out. We'll respond within one business day.
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="mt-6 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Full Name"
          required
          error={errors.name}
        >
          <input
            type="text"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Abebe Kebede"
            className="input-base"
          />
        </Field>

        <Field label="Email" required error={errors.email}>
          <input
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="you@example.com"
            className="input-base"
          />
        </Field>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Phone (optional)" error={errors.phone}>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+251 9XX XXX XXX"
            className="input-base"
          />
        </Field>

        <Field label="Subject" required error={errors.subject}>
          <select
            value={form.subject}
            onChange={(e) => update('subject', e.target.value)}
            className="input-base"
          >
            <option value="">Choose a subject…</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Message" required error={errors.message}>
        <textarea
          value={form.message}
          onChange={(e) => update('message', e.target.value)}
          rows={6}
          placeholder="Tell us how we can help…"
          className="input-base resize-y"
        />
      </Field>

      {status === 'error' && (
        <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Something went wrong. Please try again or email info@tolofinds.com.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-tolo-green hover:bg-tolo-green-dark disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition"
      >
        {status === 'submitting' ? (
          <>
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            Sending…
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            Send Message
          </>
        )}
      </button>

      <p className="text-xs text-tolo-text-muted">
        By submitting, you agree to our{' '}
        <a href="/legal/privacy" className="text-tolo-green hover:underline">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}

/* ---------------- FIELD ---------------- */
function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-tolo-text">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}