<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Spatie\Permission\Models\Role;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
        $this->configureRedirects();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
    }

    /**
     * Configure Fortify views (each rendered via Inertia).
     */
    private function configureViews(): void
    {
        /* ───────── Login ───────── */
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'canRegister'      => Features::enabled(Features::registration()),
            'status'           => $request->session()->get('status'),
        ]));

        /* ───────── Register ───────── */
        Fortify::registerView(function (Request $request) {
            return Inertia::render('auth/register', [
                'intent' => $request->query('intent'),
                'roles'  => Role::whereIn('id', [1, 2])
                    ->select('id', 'name')
                    ->orderBy('id')
                    ->get()
                    ->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])
                    ->values()
                    ->all(),
                'recaptcha' => [
                    'enabled'  => (bool) config('services.recaptcha.enabled'),
                    'site_key' => config('services.recaptcha.site_key'),
                ],
            ]);
        });

        /* ───────── Forgot Password ───────── */
        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        /* ───────── Reset Password ───────── */
        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
        ]));

        /* ───────── Verify Email ───────── */
        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        /* ───────── Two-Factor Challenge ───────── */
        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

        /* ───────── Confirm Password ───────── */
        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /**
     * Configure redirects after authentication events.
     */
    private function configureRedirects(): void
    {
        /* After login: send users to the dashboard */
        Fortify::redirects('login', '/dashboard');

        /* After registration: route providers to onboarding, others to dashboard */
        Fortify::redirects('register', function (Request $request) {
            $intent = $request->input('intent');
            $roleId = (int) $request->input('role');

            if ($intent === 'provider' || $roleId === 1) {
                return '/new-applications';
            }

            return '/dashboard';
        });

        /* After logout: back to home */
        Fortify::redirects('logout', '/');

        /* After password reset: login page */
        Fortify::redirects('password-reset', '/login');
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(
                Str::lower($request->input(Fortify::username())).'|'.$request->ip()
            );

            return Limit::perMinute(5)->by($throttleKey);
        });
    }
}