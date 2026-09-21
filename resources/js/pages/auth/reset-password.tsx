import { update } from '@/routes/password';
import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface ResetPasswordProps {
  token: string;
  email: string;
}

/** Password strength rules */
const rules = [
  { key: 'length',  label: 'At least 8 characters',         test: (v: string) => v.length >= 8 },
  { key: 'upper',   label: 'One uppercase letter (A-Z)',    test: (v: string) => /[A-Z]/.test(v) },
  { key: 'lower',   label: 'One lowercase letter (a-z)',    test: (v: string) => /[a-z]/.test(v) },
  { key: 'number',  label: 'One number (0-9)',              test: (v: string) => /\d/.test(v) },
  { key: 'special', label: 'One special character (!@#$…)', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export default function ResetPassword({ token, email }: ResetPasswordProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const results = rules.map((r) => ({ ...r, passed: r.test(password) }));
  const strength = results.filter((r) => r.passed).length;
  const allPassed = strength === rules.length;
  const mismatch = confirm.length > 0 && confirm !== password;

  const strengthLabel = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'][strength];
  const strengthColor = ['bg-red-500', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-600'][strength];

  return (
    <AuthShell
      title="Reset your password"
      description="Choose a strong password for your account. At least 8 characters with a mix of letters, numbers and symbols."
    >
      <Head title="Reset password" />

      <Form
        {...update.form()}
        transform={(data) => ({ ...data, token, email })}
        resetOnSuccess={['password', 'password_confirmation']}
        className="flex flex-col gap-5"
      >
        {({ processing, errors }) => (
          <>
            {/* Email (read-only) */}
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                readOnly
                className="bg-tolo-bg-soft"
              />
              <InputError message={errors.email} />
            </div>

            {/* New password */}
            <div className="grid gap-2">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  autoFocus
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <InputError message={errors.password} />
            </div>

            {/* Strength meter + rules */}
            {password.length > 0 && (
              <div className="grid gap-2 -mt-2">
                {/* Bar */}
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full transition-all ${strengthColor}`}
                      style={{ width: `${(strength / rules.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground w-20 text-right">
                    {strengthLabel}
                  </span>
                </div>

                {/* Rules checklist */}
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {results.map((r) => (
                    <li key={r.key} className="flex items-center gap-1.5">
                      {r.passed ? (
                        <Check className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                      <span className={r.passed ? 'text-green-700' : 'text-muted-foreground'}>
                        {r.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Confirm password */}
            <div className="grid gap-2">
              <Label htmlFor="password_confirmation">Confirm new password</Label>
              <div className="relative">
                <Input
                  id="password_confirmation"
                  type={showConfirm ? 'text' : 'password'}
                  name="password_confirmation"
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  tabIndex={-1}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <InputError message={errors.password_confirmation} />
              {mismatch && (
                <p className="text-xs text-red-600">Passwords do not match.</p>
              )}
            </div>

            <Button
              type="submit"
              className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11"
              disabled={processing || !allPassed || mismatch}
              data-test="reset-password-button"
            >
              {processing && <Spinner />}
              Reset password
            </Button>
          </>
        )}
      </Form>
    </AuthShell>
  );
}