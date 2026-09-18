import { login } from '@/routes';
import { email } from '@/routes/password';
import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthShell from '@/layouts/auth-shell';

export default function ForgotPassword({ status }: { status?: string }) {
  return (
    <AuthShell
      title="Forgot password"
      description="Enter your email address and we'll send you a link to reset your password."
      footer={
        <>
          Remembered it?{' '}
          <TextLink href={login()} className="text-tolo-green font-semibold">
            Back to log in
          </TextLink>
        </>
      }
    >
      <Head title="Forgot password" />

      {status && (
        <div className="mb-5 rounded-lg border border-tolo-green/30 bg-tolo-green-light text-tolo-green text-sm font-medium px-4 py-3 text-center">
          {status}
        </div>
      )}

      <Form {...email.form()} className="flex flex-col gap-5">
        {({ processing, errors }) => (
          <>
            <div className="grid gap-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                name="email"
                autoComplete="off"
                autoFocus
                placeholder="you@example.com"
              />
              <InputError message={errors.email} />
            </div>

            <Button
              className="w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11"
              disabled={processing}
              data-test="email-password-reset-link-button"
            >
              {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Email password reset link
            </Button>
          </>
        )}
      </Form>
    </AuthShell>
  );
}