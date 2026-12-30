import { login } from '@/routes';
import { useForm, Head } from '@inertiajs/react';
import { useRef, useState, FormEvent } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { Check, Wrench, Briefcase } from 'lucide-react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface Role {
  id: number;
  name: string;
}

interface RecaptchaConfig {
  enabled: boolean;
  site_key: string | null;
}

interface RegisterProps {
  roles?: Role[];
  intent?: string | null;
  recaptcha?: RecaptchaConfig;
}

const ROLE_TITLES: Record<number, string> = {
  1: 'Join as Service Provider',
  2: 'Join as Corporate Client',
};

export default function Register({
  roles = [],
  intent = null,
  recaptcha = { enabled: false, site_key: null },
}: RegisterProps) {
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  // Initialize useForm with all required fields
  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    email: '',
    role: intent === 'provider' ? '1' : intent === 'client' ? '2' : '',
    accept_terms: false,
    'g-recaptcha-response': '',
  });

  const captchaRequired = recaptcha.enabled && !!recaptcha.site_key;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    
    // Post to your Laravel route
    post('/register/otp', {
      onFinish: () => {
        // If reCAPTCHA was used, reset it on failure
        if (captchaRequired) {
          recaptchaRef.current?.reset();
          setData('g-recaptcha-response', '');
        }
      },
    });
  };

  return (
    <AuthShell
      title="Create your account"
      description="Join TOLO Finds in under a minute. We'll email you a secure code to verify your account."
      footer={
        <>
          Already have an account?{' '}
          <TextLink href={login()} className="text-tolo-green font-semibold">
            Log in
          </TextLink>
        </>
      }
    >
      <Head title="Register" />

      <form onSubmit={submit} className="flex flex-col gap-5">
        {/* ─── Role selector ─── */}
        <div className="grid gap-2">
          <Label>Join as</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {roles.map((role) => {
              const selected = data.role === String(role.id);
              const Icon = role.id === 1 ? Wrench : Briefcase;
              return (
                <button
                  type="button"
                  key={role.id}
                  onClick={() => setData('role', String(role.id))}
                  className={`relative flex flex-col items-start gap-2 rounded-xl border px-4 py-4 text-left transition ${
                    selected
                      ? 'border-tolo-green bg-tolo-green-light ring-1 ring-tolo-green'
                      : 'border-tolo-border bg-tolo-surface hover:bg-tolo-bg-soft'
                  }`}
                >
                  {selected && (
                    <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-tolo-green text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                  <span className="text-sm font-semibold text-tolo-text">
                    {ROLE_TITLES[role.id] ?? role.name}
                  </span>
                </button>
              );
            })}
          </div>
          <InputError message={errors.role} />
        </div>

        {/* ─── Full Name ─── */}
        <div className="grid gap-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            type="text"
            value={data.name}
            onChange={(e) => setData('name', e.target.value)}
            placeholder="Your Full Name"
            aria-invalid={!!errors.name}
          />
          <InputError message={errors.name} />
        </div>

        {/* ─── Email ─── */}
        <div className="grid gap-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            value={data.email}
            onChange={(e) => setData('email', e.target.value)}
            placeholder="Your Email"
            aria-invalid={!!errors.email}
          />
          <InputError message={errors.email} />
        </div>

        {/* ─── Terms ─── */}
        <div className="space-y-1">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={data.accept_terms}
              onChange={(e) => setData('accept_terms', e.target.checked)}
              className="mt-1 w-4 h-4 accent-[var(--tolo-green)] shrink-0"
            />
            <span className="text-xs text-tolo-text-muted leading-relaxed">
              I have read and agree to the{' '}
              <TextLink href="/legal/terms" className="text-tolo-green font-semibold hover:underline">
                Terms &amp; Conditions
              </TextLink>
              ,{' '}
              <TextLink href="/legal/privacy" className="text-tolo-green font-semibold hover:underline">
                Privacy Policy
              </TextLink>
              , and{' '}
              <TextLink href="/legal/cookies" className="text-tolo-green font-semibold hover:underline">
                Cookie Policy
              </TextLink>
              . <span className="text-red-500">*</span>
            </span>
          </label>
          <InputError message={errors.accept_terms} />
        </div>

        {/* ─── reCAPTCHA v2 widget ─── */}
        {captchaRequired && (
          <div className="pt-1">
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey={recaptcha.site_key as string}
              onChange={(token) => setData('g-recaptcha-response', token || '')}
              onExpired={() => setData('g-recaptcha-response', '')}
              onErrored={() => setData('g-recaptcha-response', '')}
            />
            <InputError message={errors['g-recaptcha-response']} />
          </div>
        )}

        <Button
          type="submit"
          className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11"
          disabled={processing}
        >
          {processing && <Spinner className="mr-2" />}
          Send Verification Code
        </Button>
      </form>
    </AuthShell>
  );
}