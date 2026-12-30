import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthShell from '@/layouts/auth-shell';

interface VerifyOtpProps {
    email: string;
    status?: string;
}

interface VerifyForm {
    code: string;
}

export default function VerifyOtp({ email, status }: VerifyOtpProps) {
    const { data, setData, post, processing, errors } = useForm<VerifyForm>({
        code: '',
    });

    // Auto-submit once 6 digits are entered
    useEffect(() => {
        if (data.code.length === 6 && !processing) {
            post('/login/verify');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.code]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login/verify');
    };

    return (
        <AuthShell
            title="Check your email"
            description={`We sent a 6-digit code to ${email}`}
            footer={
                <Link
                    href="/login"
                    className="text-tolo-green font-semibold hover:underline"
                >
                    Use a different email
                </Link>
            }
        >
            <Head title="Verify code" />

            {status && (
                <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-5">
                <div className="grid gap-2">
                    <Label htmlFor="code">Login code</Label>
                    <Input
                        id="code"
                        type="text"
                        name="code"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        required
                        autoFocus
                        tabIndex={1}
                        autoComplete="one-time-code"
                        value={data.code}
                        onChange={(e) =>
                            setData('code', e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="000000"
                        className="text-center text-2xl tracking-[0.5em] font-semibold"
                        aria-invalid={!!errors.code}
                    />
                    <InputError message={errors.code} />
                </div>

                <Button
                    type="submit"
                    className="mt-2 w-full bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold h-11 disabled:opacity-60"
                    tabIndex={2}
                    disabled={processing || data.code.length !== 6}
                    data-test="verify-otp-button"
                >
                    {processing && <Spinner />}
                    Verify &amp; log in
                </Button>

                <p className="text-xs text-center text-tolo-text-muted">
                    The code expires in 10 minutes.
                </p>
            </form>
        </AuthShell>
    );
}