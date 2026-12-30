import { Head, useForm } from '@inertiajs/react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface LoginProps {
    status?: string;
}

interface LoginForm {
    email: string;
    [key: string]: string;
}

export default function Login({ status }: LoginProps) {
    const { data, setData, post, processing, errors } = useForm<LoginForm>({
        email: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login/otp');
    };

    const showRegisterHint =
        typeof errors.email === 'string' &&
        errors.email.toLowerCase().includes('no account found');

    return (
        <AuthShell
            title="Welcome back"
            description="Enter your email and we'll send you a one-time login code."
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <TextLink href="/register" className="text-tolo-green font-semibold">
                        Create one
                    </TextLink>
                </>
            }
        >
            <Head title="Log in" />

            {status && (
                <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-5">
                <div className="grid gap-2">
                    <Label htmlFor="email">Email addresmmmmmmmms</Label>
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

                    {showRegisterHint && (
                        <TextLink
                            href={`/register?email=${encodeURIComponent(data.email)}`}
                            className="text-sm text-tolo-green font-semibold"
                        >
                            Create an account with this email →
                        </TextLink>
                    )}
                </div>

                <Button
                    type="submit"
                    className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11 disabled:opacity-60"
                    tabIndex={2}
                    disabled={processing}
                    data-test="send-otp-button"
                >
                    {processing && <Spinner />}
                    Send login code
                </Button>

                <p className="text-xs text-center text-tolo-text-muted">
                    We&apos;ll email you a 6-digit code. No password needed.
                </p>
            </form>
        </AuthShell>
    );
}