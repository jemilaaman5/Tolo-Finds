import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';
import { store } from '@/routes/password/confirm';
import { Form, Head } from '@inertiajs/react';

export default function ConfirmPassword() {
  return (
    <AuthShell
      title="Confirm your password"
      description="This is a secure area. Please confirm your password before continuing."
    >
      <Head title="Confirm password" />

      <Form {...store.form()} resetOnSuccess={['password']} className="flex flex-col gap-5">
        {({ processing, errors }) => (
          <>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                name="password"
                placeholder="Your password"
                autoComplete="current-password"
                autoFocus
              />
              <InputError message={errors.password} />
            </div>

            <Button
              className="w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11"
              disabled={processing}
              data-test="confirm-password-button"
            >
              {processing && <Spinner />}
              Confirm password
            </Button>
          </>
        )}
      </Form>
    </AuthShell>
  );
}