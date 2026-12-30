import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent, useRef, useState } from 'react';
import {
  ArrowLeft, Upload, X, CheckCircle2, AlertCircle, Loader2, FileText,
} from 'lucide-react';

interface Vacancy {
  id: number;
  title: string;
  slug: string;
  department: string | null;
  location: string;
  type: string;
}

interface Props {
  vacancy: Vacancy;
}

export default function VacancyApply({ vacancy }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cvName, setCvName] = useState<string | null>(null);

  const { data, setData, post, processing, errors, reset } = useForm<{
    full_name: string;
    email: string;
    phone: string;
    location: string;
    current_role: string;
    years_experience: string;
    cover_letter: string;
    cv: File | null;
    portfolio_url: string;
    linkedin_url: string;
    consent: boolean;
  }>({
    full_name: '',
    email: '',
    phone: '',
    location: '',
    current_role: '',
    years_experience: '',
    cover_letter: '',
    cv: null,
    portfolio_url: '',
    linkedin_url: '',
    consent: false,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    post(`/vacancy/${vacancy.slug}/apply`, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        reset();
        setCvName(null);
      },
    });
  };

  const onFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setData('cv', f);
    setCvName(f?.name ?? null);
  };

  const clearFile = () => {
    setData('cv', null);
    setCvName(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <SiteLayout title={`Apply — ${vacancy.title}`}>
      <PageHero
        eyebrow={vacancy.department ?? 'Careers'}
        title={`Apply for ${vacancy.title}`}
        description="Fill in the form below and attach your CV. No account needed — anyone can apply."
      />

      <Section>
        <div className="max-w-3xl mx-auto">
          <Link
            href={`/vacancy/${vacancy.slug}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-tolo-green hover:gap-3 transition-all mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to role details
          </Link>

          <form
            onSubmit={submit}
            className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <FormField
              label="Full name"
              required
              error={errors.full_name}
            >
              <input
                type="text"
                value={data.full_name}
                onChange={(e) => setData('full_name', e.target.value)}
                placeholder="Abebe Kebede"
                className="input-tolo"
                autoComplete="name"
              />
            </FormField>

            <div className="grid sm:grid-cols-2 gap-5">
              <FormField label="Email" required error={errors.email}>
                <input
                  type="email"
                  value={data.email}
                  onChange={(e) => setData('email', e.target.value)}
                  placeholder="you@example.com"
                  className="input-tolo"
                  autoComplete="email"
                />
              </FormField>

              <FormField label="Phone" required error={errors.phone}>
                <input
                  type="tel"
                  value={data.phone}
                  onChange={(e) => setData('phone', e.target.value)}
                  placeholder="+251 9XX XXX XXX"
                  className="input-tolo"
                  autoComplete="tel"
                />
              </FormField>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <FormField label="Location" error={errors.location}>
                <input
                  type="text"
                  value={data.location}
                  onChange={(e) => setData('location', e.target.value)}
                  placeholder="Addis Ababa, Ethiopia"
                  className="input-tolo"
                />
              </FormField>

              <FormField label="Current role" error={errors.current_role}>
                <input
                  type="text"
                  value={data.current_role}
                  onChange={(e) => setData('current_role', e.target.value)}
                  placeholder="e.g. Senior Engineer"
                  className="input-tolo"
                />
              </FormField>
            </div>

            <FormField label="Years of experience" error={errors.years_experience}>
              <input
                type="number"
                min={0}
                max={60}
                value={data.years_experience}
                onChange={(e) => setData('years_experience', e.target.value)}
                placeholder="3"
                className="input-tolo"
              />
            </FormField>

            <FormField label="Cover letter" error={errors.cover_letter}>
              <textarea
                rows={5}
                value={data.cover_letter}
                onChange={(e) => setData('cover_letter', e.target.value)}
                placeholder="Tell us why you're a great fit (optional but recommended)"
                className="input-tolo resize-y"
              />
            </FormField>

            {/* CV upload */}
            <FormField label="CV / Resume" required error={errors.cv}>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={onFilePick}
                className="hidden"
              />
              {!cvName ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-tolo-border rounded-xl p-6 text-center hover:border-tolo-green transition-colors group"
                >
                  <Upload className="w-8 h-8 text-tolo-green mx-auto mb-2 group-hover:scale-110 transition-transform" />
                  <div className="text-sm font-semibold text-tolo-text">
                    Click to upload your CV
                  </div>
                  <div className="text-xs text-tolo-text-muted mt-1">
                    PDF, DOC, or DOCX — max 5 MB
                  </div>
                </button>
              ) : (
                <div className="flex items-center gap-3 bg-tolo-green-light border border-tolo-border rounded-xl p-4">
                  <FileText className="w-5 h-5 text-tolo-green shrink-0" />
                  <span className="flex-1 text-sm font-medium text-tolo-text truncate">
                    {cvName}
                  </span>
                  <button
                    type="button"
                    onClick={clearFile}
                    aria-label="Remove file"
                    className="p-1.5 rounded-lg text-tolo-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </FormField>

            <div className="grid sm:grid-cols-2 gap-5">
              <FormField label="Portfolio URL" error={errors.portfolio_url}>
                <input
                  type="url"
                  value={data.portfolio_url}
                  onChange={(e) => setData('portfolio_url', e.target.value)}
                  placeholder="https://..."
                  className="input-tolo"
                />
              </FormField>

              <FormField label="LinkedIn URL" error={errors.linkedin_url}>
                <input
                  type="url"
                  value={data.linkedin_url}
                  onChange={(e) => setData('linkedin_url', e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="input-tolo"
                />
              </FormField>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={data.consent}
                onChange={(e) => setData('consent', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-tolo-border text-tolo-green focus:ring-tolo-green"
              />
              <span className="text-sm text-tolo-text-muted leading-relaxed">
                I confirm the information provided is accurate and consent to TOLO Finds storing
                my application for recruitment purposes.
              </span>
            </label>
            {errors.consent && <ErrorText>{errors.consent}</ErrorText>}

            <button
              type="submit"
              disabled={processing}
              className="w-full bg-tolo-green hover:bg-tolo-green-dark disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition inline-flex items-center justify-center gap-2"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Application'
              )}
            </button>
          </form>
        </div>
      </Section>
    </SiteLayout>
  );
}

/* ── small helpers ── */
function FormField({
  label, required, error, children,
}: {
  label: string; required?: boolean; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-tolo-text mb-1.5">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      {children}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5" />
      {children}
    </p>
  );
}