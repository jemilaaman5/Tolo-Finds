import { update } from '@/routes/password';
import { Form, Head } from '@inertiajs/react';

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

export default function ResetPassword({ token, email }: ResetPasswordProps) {
  return (
    <AuthShell
      title="Reset your password"
      description="Choose a new password for your account. Make it strong — at least 8 characters."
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

            <div className="grid gap-2">
              <Label htmlFor="password">New password</Label>
              <Input
                id="password"
                type="password"
                name="password"
                autoComplete="new-password"
                autoFocus
                placeholder="At least 8 characters"
              />
              <InputError message={errors.password} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password_confirmation">Confirm new password</Label>
              <Input
                id="password_confirmation"
                type="password"
                name="password_confirmation"
                autoComplete="new-password"
                placeholder="Repeat your new password"
              />
              <InputError message={errors.password_confirmation} />
            </div>

            <Button
              type="submit"
              className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11"
              disabled={processing}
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