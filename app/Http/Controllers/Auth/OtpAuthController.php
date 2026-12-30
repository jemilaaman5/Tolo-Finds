<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;

class OtpAuthController extends Controller
{
    public function __construct(private OtpService $otp) {}

    /* ══════════════════════════════════════════════════════════════
       LOGIN  (no reCAPTCHA — requires an existing account)
       ══════════════════════════════════════════════════════════════ */

    public function showLogin(Request $request)
    {
        return Inertia::render('auth/login', [
            'status' => session('status'),
        ]);
    }

    public function requestOtp(Request $request)
    {
        $data = $request->validate([
            'email'         => ['required', 'email', 'max:191'],
            'referral_code' => ['nullable', 'string', 'max:16'],
        ]);

        $existing = User::where('email', $data['email'])->first();

        // ── 1. Must already be registered ──
        if (! $existing) {
            throw ValidationException::withMessages([
                'email' => 'No account found with this email. Please register first.',
            ]);
        }

        // ── 2. Must not be deactivated ──
        if ($existing->is_active === false) {
            throw ValidationException::withMessages([
                'email' => 'This account is disabled. Please contact support.',
            ]);
        }

        // ── 3. Send OTP ──
        $this->otp->generate($data['email'], 'login');

        $request->session()->put('otp_email', $data['email']);
        $request->session()->put('otp_purpose', 'login');

        if (! empty($data['referral_code'])) {
            $request->session()->put('otp_referral', $data['referral_code']);
        }

        return redirect()
            ->route('otp.verify.show')
            ->with('status', 'We sent a 6-digit code to your email.');
    }

    /* ══════════════════════════════════════════════════════════════
       REGISTER  (reCAPTCHA enforced)
       ══════════════════════════════════════════════════════════════ */

    public function showRegister(Request $request)
    {
        $roles = Role::query()
            ->whereIn('id', [1, 2])
            ->select('id', 'name')
            ->orderBy('id')
            ->get();

        return Inertia::render('auth/register', [
            'roles'          => $roles,
            'intent'         => $request->query('intent'),
            'prefilledEmail' => $request->query('email'),
            'recaptcha'      => [
                'enabled'  => (bool) config('services.recaptcha.enabled'),
                'site_key' => config('services.recaptcha.site_key'),
            ],
        ]);
    }

    public function requestRegisterOtp(Request $request)
    {
        $rules = [
            'email'         => ['required', 'email', 'max:191'],
            'role'          => ['required', 'integer', Rule::in([1, 2])],
            'referral_code' => ['nullable', 'string', 'max:16'],
            'accept_terms'  => ['accepted'],
        ];

        if (config('services.recaptcha.enabled')) {
            $rules['g-recaptcha-response'] = ['required', 'string'];
        }

        $data = $request->validate($rules, [
            'role.required'                 => 'Please choose how you want to join.',
            'role.in'                       => 'The selected account type is not allowed.',
            'accept_terms.accepted'         => 'You must accept the Terms, Privacy Policy, and Cookie Policy.',
            'g-recaptcha-response.required' => 'Please complete the reCAPTCHA challenge.',
        ]);

        if (config('services.recaptcha.enabled')) {
            $this->verifyRecaptcha($data['g-recaptcha-response'], $request->ip());
        }

        $existing = User::where('email', $data['email'])->first();

        if ($existing) {
            if ($existing->is_active === false) {
                throw ValidationException::withMessages([
                    'email' => 'This account is disabled. Please contact support.',
                ]);
            }

            throw ValidationException::withMessages([
                'email' => 'An account with this email already exists. Please log in instead.',
            ]);
        }

        $this->otp->generate($data['email'], 'register');

        $request->session()->put('otp_email', $data['email']);
        $request->session()->put('otp_purpose', 'register');
        $request->session()->put('otp_role_id', (int) $data['role']);

        if (! empty($data['referral_code'])) {
            $request->session()->put('otp_referral', $data['referral_code']);
        }

        return redirect()
            ->route('otp.verify.show')
            ->with('status', 'We sent a 6-digit code to your email.');
    }

    /* ══════════════════════════════════════════════════════════════
       SHARED VERIFY
       ══════════════════════════════════════════════════════════════ */

    public function showVerify(Request $request)
    {
        if (! $request->session()->has('otp_email')) {
            return redirect()->route('login');
        }

        return Inertia::render('auth/verify-otp', [
            'email'   => $request->session()->get('otp_email'),
            'purpose' => $request->session()->get('otp_purpose', 'login'),
            'status'  => $request->session()->get('status'),
        ]);
    }

    public function verify(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'digits:6'],
        ]);

        $email    = $request->session()->get('otp_email');
        $purpose  = $request->session()->get('otp_purpose', 'login');
        $roleId   = $request->session()->get('otp_role_id');
        $referral = $request->session()->get('otp_referral');

        if (! $email) {
            return redirect()->route('login');
        }

        $user = $this->otp->verify($email, $data['code'], $purpose, $referral);

        if (! $user) {
            throw ValidationException::withMessages([
                'code' => 'The code is invalid or has expired.',
            ]);
        }

        // Mark email as verified so `verified` middleware (if used) passes.
        if (is_null($user->email_verified_at)) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        // Assign role on register (if not already set).
        if ($purpose === 'register' && $roleId && $user->roles()->count() === 0) {
            $role = Role::find($roleId);
            if ($role) {
                $user->syncRoles([$role]);
            }
        }

        // Capture redirect BEFORE the session is regenerated.
        $redirectTo = $request->session()->pull(
            'otp.redirect',
            route('dashboard', absolute: false)
        );

        Auth::login($user);

        $request->session()->forget([
            'otp_email',
            'otp_purpose',
            'otp_role_id',
            'otp_referral',
        ]);
        $request->session()->regenerate();

        // Only allow safe, same-origin redirects.
        if (
            ! is_string($redirectTo) ||
            ! (str_starts_with($redirectTo, '/') || str_starts_with($redirectTo, url('/')))
        ) {
            $redirectTo = route('dashboard', absolute: false);
        }

        return redirect()->to($redirectTo);
    }

    /* ══════════════════════════════════════════════════════════════
       RESEND
       ══════════════════════════════════════════════════════════════ */

    public function resend(Request $request)
    {
        $email   = $request->session()->get('otp_email');
        $purpose = $request->session()->get('otp_purpose', 'login');

        if (! $email) {
            return redirect()->route('login');
        }

        $this->otp->generate($email, $purpose);

        return back()->with('status', 'A fresh code has been sent.');
    }

    /* ══════════════════════════════════════════════════════════════
       LOGOUT
       ══════════════════════════════════════════════════════════════ */

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    /* ══════════════════════════════════════════════════════════════
       RECAPTCHA VERIFIER  (register only)
       ══════════════════════════════════════════════════════════════ */

    protected function verifyRecaptcha(string $token, ?string $ip): void
    {
        $secret = config('services.recaptcha.secret_key');

        if (! $secret) {
            throw ValidationException::withMessages([
                'g-recaptcha-response' => 'reCAPTCHA is not configured.',
            ]);
        }

        $response = Http::asForm()->post(
            'https://www.google.com/recaptcha/api/siteverify',
            [
                'secret'   => $secret,
                'response' => $token,
                'remoteip' => $ip,
            ]
        );

        $body = $response->json();

        if (! ($body['success'] ?? false)) {
            throw ValidationException::withMessages([
                'g-recaptcha-response' => 'reCAPTCHA verification failed. Please try again.',
            ]);
        }
    }
}