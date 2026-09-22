import { login } from '@/routes';
import { store } from '@/routes/register';
import { Form, Head } from '@inertiajs/react';
import { useRef, useState } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { Eye, EyeOff, Check, Wrench, Briefcase } from 'lucide-react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

/* ────────── Types ────────── */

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

interface FormValues {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  password_confirmation?: string;
  accept_terms?: string;
  role?: string;
  'g-recaptcha-response'?: string;
}

/* ────────── Validation ────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: FormValues, acceptTerms: boolean): FieldErrors {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 120) {
    errors.name = 'Name must be under 120 characters.';
  } else if (!/^[\p{L}\s'.-]+$/u.test(name)) {
    errors.name = "Name can only contain letters, spaces, and ' - . characters.";
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  } else if (email.length > 200) {
    errors.email = 'Email is too long.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (values.password.length > 72) {
    errors.password = 'Password must be under 72 characters.';
  } else if (!/[a-zA-Z]/.test(values.password) || !/[0-9]/.test(values.password)) {
    errors.password = 'Password must contain at least one letter and one number.';
  }

  if (!values.password_confirmation) {
    errors.password_confirmation = 'Please confirm your password.';
  } else if (values.password !== values.password_confirmation) {
    errors.password_confirmation = 'Passwords do not match.';
  }

  if (!values.role) {
    errors.role = 'Please choose how you want to join.';
  } else if (!['1', '2'].includes(values.role)) {
    errors.role = 'The selected account type is not allowed.';
  }

  if (!acceptTerms) {
    errors.accept_terms = 'You must accept the Terms & Conditions and Privacy Policy.';
  }

  return errors;
}

/* ────────── Password strength ────────── */

function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const clamped = Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
  const label =
    clamped <= 1 ? 'Weak' :
    clamped === 2 ? 'Fair' :
    clamped === 3 ? 'Good' :
    'Strong';
  return { score: clamped, label };
}

/* ────────── Branded role labels ────────── */

const ROLE_TITLES: Record<number, string> = {
  1: 'Join as Service Provider',
  2: 'Join as Corporate Client',
};

const ROLE_HINTS: Record<number, string> = {
  1: 'Offer your skills, get hired, and grow your service business.',
  2: 'Hire trusted providers for your team, office, or home.',
};

/* ────────── Page ────────── */

export default function Register({
  roles = [],
  intent = null,
  recaptcha = { enabled: false, site_key: null },
}: RegisterProps) {
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const [values, setValues] = useState<FormValues>(() => ({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    role:
      intent === 'provider' ? '1' :
      intent === 'client'   ? '2' :
      '',
  }));

  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const update = (field: keyof FormValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (touched[field]) {
      setErrors(validate({ ...values, [field]: value }, acceptTerms));
    }
  };

  const blur = (field: keyof FormValues) => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(values, acceptTerms));
  };

  const selectRole = (roleId: string) => {
    setValues((v) => ({ ...v, role: roleId }));
    setTouched((t) => ({ ...t, role: true }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.role;
      return next;
    });
  };

  const strength = passwordStrength(values.password);

  const captchaRequired = recaptcha.enabled && !!recaptcha.site_key;
  const canSubmit =
    acceptTerms &&
    !!values.role &&
    (!captchaRequired || !!captchaToken);

  return (
    <AuthShell
      title="Create your account"
      description="Join TOLO Finds in under a minute. Choose how you want to use the platform and get started."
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

      <Form
        {...store.form()}
        resetOnSuccess={['password', 'password_confirmation']}
        disableWhileProcessing
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          const allErrors = validate(values, acceptTerms);
          setErrors(allErrors);

          if (captchaRequired && !captchaToken) {
            setErrors((prev) => ({
              ...prev,
              'g-recaptcha-response': 'Please complete the reCAPTCHA challenge.',
            }));
            e.preventDefault();
            return;
          }

          setTouched({
            name: true,
            email: true,
            password: true,
            password_confirmation: true,
            role: true,
          });

          if (Object.keys(allErrors).length > 0) {
            e.preventDefault();
          }
        }}
      >
        {({ processing, errors: serverErrors }) => {
          const merged: FieldErrors = {
            ...errors,
            ...(serverErrors.name && { name: serverErrors.name }),
            ...(serverErrors.email && { email: serverErrors.email }),
            ...(serverErrors.password && { password: serverErrors.password }),
            ...(serverErrors.password_confirmation && {
              password_confirmation: serverErrors.password_confirmation,
            }),
            ...(serverErrors.role && { role: serverErrors.role }),
            ...(serverErrors.accept_terms && {
              accept_terms: serverErrors.accept_terms,
            }),
            ...(serverErrors['g-recaptcha-response'] && {
              'g-recaptcha-response': serverErrors['g-recaptcha-response'],
            }),
          };

          return (
            <>
              {/* Hidden fields matching native form names */}
              <input type="hidden" name="name" value={values.name} />
              <input type="hidden" name="email" value={values.email} />
              <input type="hidden" name="password" value={values.password} />
              <input
                type="hidden"
                name="password_confirmation"
                value={values.password_confirmation}
              />
              <input type="hidden" name="accept_terms" value={acceptTerms ? '1' : '0'} />
              <input type="hidden" name="role" value={values.role} />
              <input
                type="hidden"
                name="g-recaptcha-response"
                value={captchaToken ?? ''}
              />

              {/* ─── Role selector ─── */}
              <div className="grid gap-2">
                <Label>Join as</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {roles.length === 0 ? (
                    <p className="text-xs text-red-600">
                      No account types available. Please contact support.
                    </p>
                  ) : (
                    roles.map((role) => {
                      const selected = values.role === String(role.id);
                      const Icon = role.id === 1 ? Wrench : Briefcase;
                      return (
                        <button
                          type="button"
                          key={role.id}
                          onClick={() => selectRole(String(role.id))}
                          aria-pressed={selected}
                          tabIndex={0}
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

                          <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-tolo-green-light text-tolo-green">
                            <Icon className="w-4.5 h-4.5" />
                          </span>

                          <span className="text-sm font-semibold text-tolo-text">
                            {ROLE_TITLES[role.id] ?? role.name}
                          </span>

                          <span className="text-xs text-tolo-text-muted leading-relaxed">
                            {ROLE_HINTS[role.id] ?? 'Select this account type.'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <InputError message={merged.role} />
              </div>

              {/* ─── Full Name ─── */}
              <div className="grid gap-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  type="text"
                  required
                  tabIndex={1}
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => update('name', e.target.value)}
                  onBlur={() => blur('name')}
                  placeholder="Your Full Name"
                  aria-invalid={!!merged.name}
                />
                <InputError message={merged.name} />
              </div>

              {/* ─── Email ─── */}
              <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  tabIndex={2}
                  autoComplete="email"
                  value={values.email}
                  onChange={(e) => update('email', e.target.value)}
                  onBlur={() => blur('email')}
                  placeholder="Your Email"
                  aria-invalid={!!merged.email}
                />
                <InputError message={merged.email} />
              </div>

              {/* ─── Password ─── */}
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    tabIndex={3}
                    autoComplete="new-password"
                    value={values.password}
                    onChange={(e) => update('password', e.target.value)}
                    onBlur={() => blur('password')}
                    placeholder="At least 8 characters"
                    className="pr-11"
                    aria-invalid={!!merged.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-tolo-text-muted hover:text-tolo-green hover:bg-tolo-green-light transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {values.password && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((n) => (
                        <span
                          key={n}
                          className={`h-1 flex-1 rounded-full transition ${
                            strength.score >= n
                              ? strength.score <= 1
                                ? 'bg-red-500'
                                : strength.score === 2
                                ? 'bg-yellow-500'
                                : 'bg-tolo-green'
                              : 'bg-tolo-border'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-tolo-text-muted">
                      Strength: <span className="font-semibold text-tolo-text">{strength.label}</span>
                    </p>
                  </div>
                )}

                <InputError message={merged.password} />
              </div>

              {/* ─── Confirm Password ─── */}
              <div className="grid gap-2">
                <Label htmlFor="password_confirmation">Confirm password</Label>
                <div className="relative">
                  <Input
                    id="password_confirmation"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    tabIndex={4}
                    autoComplete="new-password"
                    value={values.password_confirmation}
                    onChange={(e) => update('password_confirmation', e.target.value)}
                    onBlur={() => blur('password_confirmation')}
                    placeholder="Repeat your password"
                    className="pr-11"
                    aria-invalid={!!merged.password_confirmation}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    title={showConfirm ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-tolo-text-muted hover:text-tolo-green hover:bg-tolo-green-light transition"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <InputError message={merged.password_confirmation} />
              </div>

              {/* ─── Terms ─── */}
              <div className="space-y-1">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAcceptTerms(checked);
                      if (checked) {
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.accept_terms;
                          return next;
                        });
                      }
                    }}
                    tabIndex={5}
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
                {merged.accept_terms && (
                  <p className="ml-7 text-xs text-red-600">{merged.accept_terms}</p>
                )}
              </div>

              {/* ─── reCAPTCHA v2 widget ─── */}
              {captchaRequired && (
                <div className="pt-1">
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    sitekey={recaptcha.site_key as string}
                    onChange={(token) => {
                      setCaptchaToken(token);
                      if (token) {
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next['g-recaptcha-response'];
                          return next;
                        });
                      }
                    }}
                    onExpired={() => setCaptchaToken(null)}
                    onErrored={() => setCaptchaToken(null)}
                  />
                  {merged['g-recaptcha-response'] && (
                    <p className="mt-1.5 text-xs text-red-500">
                      {merged['g-recaptcha-response']}
                    </p>
                  )}
                </div>
              )}

              <Button
                type="submit"
                className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11 disabled:opacity-60"
                tabIndex={6}
                disabled={processing || !canSubmit}
                data-test="register-user-button"
              >
                {processing && <Spinner />}
                Create account
              </Button>

              {captchaRequired && !captchaToken && acceptTerms && values.role && (
                <p className="text-xs text-tolo-text-muted text-center">
                  Please complete the reCAPTCHA challenge to continue.
                </p>
              )}
            </>
          );
        }}
      </Form>
    </AuthShell>
  );
}