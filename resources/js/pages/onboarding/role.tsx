import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface Role { id: number; name: string; }
interface Props { roles: Role[]; }

const ROLE_HINTS: Record<number, string> = {
  1: 'Find help from people nearby.',
  2: 'Offer your services and earn.',
};

const ROLE_TITLES: Record<number, string> = {
  1: 'I need help',
  2: 'I offer services',
};

export default function OnboardingRole({ roles = [] }: Props) {
  const { data, setData, post, processing, errors } = useForm<{ role: string }>({ role: '' });
  const [touched, setTouched] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!data.role) return;
    post('/onboarding/role');
  };

  return (
    <AuthShell
      title="How will you use TOLO Finds?"
      description="Choose your account type. This determines what you can do on the platform."
    >
      <Head title="Choose your role" />

      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {roles.map((role) => {
            const selected = data.role === String(role.id);
            return (
              <button
                type="button"
                key={role.id}
                onClick={() => { setData('role', String(role.id)); setTouched(true); }}
                aria-pressed={selected}
                className={`relative flex flex-col items-start gap-1.5 rounded-xl border px-4 py-4 text-left transition ${
                  selected ? 'border-tolo-green bg-tolo-green-light ring-1 ring-tolo-green'
                           : 'border-tolo-border bg-tolo-surface hover:bg-tolo-bg-soft'
                }`}
              >
                {selected && (
                  <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-tolo-green text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <span className="text-sm font-semibold text-tolo-text capitalize">
                  {ROLE_TITLES[role.id] ?? role.name}
                </span>
                <span className="text-xs text-tolo-text-muted leading-relaxed">
                  {ROLE_HINTS[role.id] ?? 'Select this account type.'}
                </span>
              </button>
            );
          })}
        </div>

        {roles.length === 0 && (
          <p className="text-xs text-red-600">No account types available. Please contact support.</p>
        )}
        {touched && !data.role && roles.length > 0 && (
          <p className="text-xs text-red-600">Please choose an account type.</p>
        )}
        {errors.role && <p className="text-xs text-red-600">{errors.role}</p>}

        <Button type="submit" disabled={processing || !data.role}
          className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11 disabled:opacity-60">
          {processing && <Spinner />}
          Continue
        </Button>
      </form>
    </AuthShell>
  );
}