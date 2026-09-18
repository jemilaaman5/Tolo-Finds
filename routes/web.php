<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;

/* ─────────────────────────────────────────────
 |  Fortify owns:
 |    GET/POST /login, /register, /logout,
 |    password reset, email verification.
 * ───────────────────────────────────────────── */

// Home
Route::get('/', fn () => Inertia::render('welcome'))->name('home');

/* ─── Onboarding (auth only) ─── */
Route::middleware('auth')->group(function () {
    Route::get('/onboarding/role', function (Request $request) {
        if ($request->user()->roles()->count() > 0) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('onboarding/role', [
            'roles' => Role::whereIn('id', [1, 2])
                ->select('id', 'name')
                ->orderBy('id')
                ->get(),
        ]);
    })->name('onboarding.role');

    Route::post('/onboarding/role', function (Request $request) {
        $data = $request->validate([
            'role' => ['required', 'integer', Rule::in([1, 2])],
        ], [
            'role.required' => 'Please choose an account type.',
            'role.in'       => 'The selected account type is not allowed.',
        ]);

        $role = Role::whereIn('id', [1, 2])->findOrFail($data['role']);
        $request->user()->syncRoles([$role]);

        return redirect()->route('dashboard');
    })->name('onboarding.role.store');
});

/* ─── Authenticated + verified + has role ─── */
Route::middleware(['auth', 'verified', 'has.role'])->group(function () {
    Route::get('dashboard', fn () => Inertia::render('dashboard'))->name('dashboard');

    Route::get('/users', fn () => Inertia::render('users/index'))
        ->name('users.index')
        ->middleware('can:view users');

    Route::get('/reports', fn () => Inertia::render('reports/index'))
        ->name('reports.index')
        ->middleware('can:view reports');

    Route::get('/manage-accounts', fn () => Inertia::render('manage-accounts/index'))
        ->name('manage-accounts.index')
        ->middleware('can:manage-accounts');
});

/* ─── API ─── */
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user/permissions', [App\Http\Controllers\Api\PermissionController::class, 'getUserPermissions']);
});

/* ─── Public pages ─── */
Route::get('/services', fn () => Inertia::render('services/index'))->name('services.index');
Route::get('/services/{category}', fn ($category) => Inertia::render('services/show', ['category' => $category]))
    ->name('services.show');

Route::get('/providers/guidelines', fn () => Inertia::render('providers/guidelines'))->name('providers.guidelines');
Route::get('/providers/faqs', fn () => Inertia::render('providers/faqs'))->name('providers.faqs');

Route::get('/providers/register', function () {
    return redirect()->route('register', ['intent' => 'provider']);
})->name('providers.register');

Route::get('/guides/how-it-works', fn () => Inertia::render('guides/how-it-works'))->name('guides.how-it-works');
Route::get('/guides/safety', fn () => Inertia::render('guides/safety'))->name('guides.safety');

Route::get('/blog', fn () => Inertia::render('blog/index'))->name('blog.index');

Route::get('/about', fn () => Inertia::render('about'))->name('about');
Route::get('/contact', fn () => Inertia::render('contact'))->name('contact');

Route::get('/legal/terms',      fn () => Inertia::render('legal/terms'))->name('legal.terms');
Route::get('/legal/privacy',    fn () => Inertia::render('legal/privacy'))->name('legal.privacy');
Route::get('/legal/cookies',    fn () => Inertia::render('legal/cookies'))->name('legal.cookies');
Route::get('/legal/disclaimer', fn () => Inertia::render('legal/disclaimer'))->name('legal.disclaimer');

require __DIR__.'/settings.php';