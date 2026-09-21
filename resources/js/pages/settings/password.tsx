import PasswordController from '@/actions/App/Http/Controllers/Settings/PasswordController';
import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Form, Head } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';

import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/user-password';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Password settings',
        href: edit().url,
    },
];

/** Password strength rules */
const rules = [
    { key: 'length',  label: 'At least 8 characters',         test: (v: string) => v.length >= 8 },
    { key: 'upper',   label: 'One uppercase letter (A-Z)',    test: (v: string) => /[A-Z]/.test(v) },
    { key: 'lower',   label: 'One lowercase letter (a-z)',    test: (v: string) => /[a-z]/.test(v) },
    { key: 'number',  label: 'One number (0-9)',              test: (v: string) => /\d/.test(v) },
    { key: 'special', label: 'One special character (!@#$…)', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const results = rules.map((r) => ({ ...r, passed: r.test(password) }));
    const strength = results.filter((r) => r.passed).length;
    const allPassed = strength === rules.length;
    const mismatch = confirm.length > 0 && confirm !== password;

    const strengthLabel = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'][strength];
    const strengthColor = [
        'bg-red-500', 'bg-red-500', 'bg-orange-500',
        'bg-yellow-500', 'bg-lime-500', 'bg-green-600',
    ][strength];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Password settings" />

            <h1 className="sr-only">Password Settings</h1>

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall
                        title="Update password"
                        description="Ensure your account is using a long, random password to stay secure"
                    />

                    <Form
                        {...PasswordController.update.form()}
                        options={{ preserveScroll: true }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        onError={(errors) => {
                            if (errors.password) {
                                passwordInput.current?.focus();
                            }
                            if (errors.current_password) {
                                currentPasswordInput.current?.focus();
                            }
                        }}
                        className="space-y-6"
                    >
                        {({ errors, processing, recentlySuccessful }) => (
                            <>
                                {/* Current password */}
                                <div className="grid gap-2">
                                    <Label htmlFor="current_password">
                                        Current password
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="current_password"
                                            ref={currentPasswordInput}
                                            name="current_password"
                                            type={showCurrent ? 'text' : 'password'}
                                            className="mt-1 block w-full pr-10"
                                            autoComplete="current-password"
                                            placeholder="Current password"
                                        />
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() => setShowCurrent((s) => !s)}
                                            aria-label={showCurrent ? 'Hide password' : 'Show password'}
                                            className="absolute inset-y-0 right-0 mt-1 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                        >
                                            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.current_password} />
                                </div>

                                {/* New password */}
                                <div className="grid gap-2">
                                    <Label htmlFor="password">New password</Label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            ref={passwordInput}
                                            name="password"
                                            type={showNew ? 'text' : 'password'}
                                            className="mt-1 block w-full pr-10"
                                            autoComplete="new-password"
                                            placeholder="New password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() => setShowNew((s) => !s)}
                                            aria-label={showNew ? 'Hide password' : 'Show password'}
                                            className="absolute inset-y-0 right-0 mt-1 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                        >
                                            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.password} />

                                    {/* Strength meter + checklist */}
                                    {password.length > 0 && (
                                        <div className="mt-1 grid gap-2">
                                            <div className="flex items-center gap-2">
                                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className={`h-full transition-all ${strengthColor}`}
                                                        style={{ width: `${(strength / rules.length) * 100}%` }}
                                                    />
                                                </div>
                                                <span className="w-20 text-right text-xs font-medium text-muted-foreground">
                                                    {strengthLabel}
                                                </span>
                                            </div>

                                            <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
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
                                </div>

                                {/* Confirm password */}
                                <div className="grid gap-2">
                                    <Label htmlFor="password_confirmation">
                                        Confirm password
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="password_confirmation"
                                            name="password_confirmation"
                                            type={showConfirm ? 'text' : 'password'}
                                            className="mt-1 block w-full pr-10"
                                            autoComplete="new-password"
                                            placeholder="Confirm password"
                                            value={confirm}
                                            onChange={(e) => setConfirm(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() => setShowConfirm((s) => !s)}
                                            aria-label={showConfirm ? 'Hide password' : 'Show password'}
                                            className="absolute inset-y-0 right-0 mt-1 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                        >
                                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.password_confirmation} />
                                    {mismatch && (
                                        <p className="text-xs text-red-600">Passwords do not match.</p>
                                    )}
                                </div>

                                <div className="flex items-center gap-4">
                                    <Button
                                        disabled={processing || !allPassed || mismatch}
                                        data-test="update-password-button"
                                    >
                                        Save password
                                    </Button>

                                    <Transition
                                        show={recentlySuccessful}
                                        enter="transition ease-in-out"
                                        enterFrom="opacity-0"
                                        leave="transition ease-in-out"
                                        leaveTo="opacity-0"
                                    >
                                        <p className="text-sm text-neutral-600">Saved</p>
                                    </Transition>
                                </div>
                            </>
                        )}
                    </Form>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}