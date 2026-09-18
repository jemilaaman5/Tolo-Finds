import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface LoginProps {
  canResetPassword?: boolean;
  canRegister?: boolean;
  status?: string;
}

interface LoginForm {
  email: string;
  password: string;
  remember: boolean;
}

export default function Login({
  canResetPassword = true,
  canRegister = true,
  status,
}: LoginProps) {
  const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
    email: '',
    password: '',
    remember: false,
  });

  const [showPassword, setShowPassword] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/login', {
      onFinish: () => reset('password'),
    });
  };

  return (
    <AuthShell
      title="Welcome back"
      description="Log in to your TOLO Finds account to continue."
      footer={
        canRegister ? (
          <>
            Don&apos;t have an account?{' '}
            <TextLink href="/register" className="text-tolo-green font-semibold">
              Create one
            </TextLink>
          </>
        ) : null
      }
    >
      <Head title="Log in" />

      {status && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          {status}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-5">
        {/* ─── Email ─── */}
        <div className="grid gap-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            name="email"
            required
            autoFocus
            tabIndex={1}
            autoComplete="email"
            value={data.email}
            onChange={(e) => setData('email', e.target.value)}
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
          />
          <InputError message={errors.email} />
        </div>

        {/* ─── Password ─── */}
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {canResetPassword && (
              <TextLink
                href="/forgot-password"
                className="text-xs text-tolo-green font-semibold hover:underline"
              >
                Forgot password?
              </TextLink>
            )}
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
              tabIndex={2}
              autoComplete="current-password"
              value={data.password}
              onChange={(e) => setData('password', e.target.value)}
              placeholder="Your password"
              className="pr-11"
              aria-invalid={!!errors.password}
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
          <InputError message={errors.password} />
        </div>

        {/* ─── Remember me ─── */}
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            name="remember"
            checked={data.remember}
            onChange={(e) => setData('remember', e.target.checked)}
            tabIndex={3}
            className="h-4 w-4 accent-[var(--tolo-green)] shrink-0"
          />
          <span className="text-sm text-tolo-text-muted">Remember me</span>
        </label>

        {/* ─── Submit ─── */}
        <Button
          type="submit"
          className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11 disabled:opacity-60"
          tabIndex={4}
          disabled={processing}
          data-test="login-button"
        >
          {processing && <Spinner />}
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}