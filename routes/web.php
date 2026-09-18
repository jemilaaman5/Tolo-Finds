<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use App\Models\Service;
use App\Models\ServiceCategory;

/* ─────────────────────────────────────────────
 |  Fortify owns:
 |    GET/POST /login, /register, /logout,
 |    password reset, email verification.
 * ───────────────────────────────────────────── */

// Home
Route::get('/', function () {
    $partners = \App\Models\Partner::query()
        ->active()
        ->ordered()
        ->get()
        ->map(fn ($p) => $p->toFrontendArray());

    $latestBlogs = \App\Models\Blog::query()
        ->published()
        ->orderByDesc('published_at')
        ->limit(3)
        ->get()
        ->map(fn ($b) => $b->toFrontendArray());

    return Inertia::render('welcome', [
        'partners'    => $partners,
        'latestBlogs' => $latestBlogs,
    ]);
})->name('home');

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

/* ─── Blog (public) ─── */

// Blog index — paginated list + optional category filter
Route::get('/blog', function (Request $request) {
    $categorySlug = $request->query('category');
    $search       = trim((string) $request->query('q', ''));

    $query = \App\Models\Blog::query()
        ->published()
        ->with('category')
        ->orderByDesc('published_at');

    if ($categorySlug) {
        $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
    }

    if ($search !== '') {
        $query->where(function ($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")
              ->orWhere('excerpt', 'like', "%{$search}%");
        });
    }

    $blogs = $query->paginate(9)->through(fn ($b) => $b->toFrontendArray());

    $categories = \App\Models\BlogCategory::query()
        ->active()
        ->ordered()
        ->get()
        ->map(fn ($c) => [
            'id'    => $c->id,
            'slug'  => $c->slug,
            'name'  => $c->name,
            'count' => $c->blogs()->published()->count(),
        ]);

    return Inertia::render('blog/index', [
        'blogs'          => $blogs,
        'categories'     => $categories,
        'activeCategory' => $categorySlug,
        'search'         => $search,
    ]);
})->name('blog.index');

// Single blog post
Route::get('/blog/{blog:slug}', function (\App\Models\Blog $blog) {
    abort_if($blog->status !== 'published' || $blog->published_at === null, 404);

    $blog->incrementViews();

    $related = \App\Models\Blog::query()
        ->published()
        ->where('id', '!=', $blog->id)
        ->when($blog->blog_category_id, fn ($q) => $q->where('blog_category_id', $blog->blog_category_id))
        ->orderByDesc('published_at')
        ->limit(3)
        ->get()
        ->map(fn ($b) => $b->toFrontendArray());

    return Inertia::render('blog/show', [
        'blog'    => array_merge($blog->toFrontendArray(), [
            'content' => $blog->content,
            'tags'    => $blog->tags ?? [],
            'author'  => $blog->author ? [
                'name'   => $blog->author->name,
                'avatar' => null,
            ] : null,
        ]),
        'related' => $related,
    ]);
})->name('blog.show');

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

/* ─── Search ─── */
Route::get('/search', function (Request $request) {
    $q = trim((string) $request->query('q', ''));

    if ($q === '') {
        return redirect()->route('services.index');
    }

    $service = \App\Models\Service::query()
        ->active()
        ->where(function ($query) use ($q) {
            $query->where('title', 'like', "%{$q}%")
                  ->orWhere('description', 'like', "%{$q}%");
        })
        ->with('category')
        ->orderByDesc('is_featured')
        ->orderBy('sort_order')
        ->first();

    if ($service) {
        return redirect()->route('services.service.show', [
            'category' => $service->category->slug,
            'service'  => $service->slug,
        ]);
    }

    $category = \App\Models\ServiceCategory::query()
        ->active()
        ->where(function ($query) use ($q) {
            $query->where('name', 'like', "%{$q}%")
                  ->orWhere('description', 'like', "%{$q}%");
        })
        ->first();

    if ($category) {
        return redirect()->route('services.show', ['category' => $category->slug]);
    }

    return redirect()->route('services.index', ['q' => $q]);
})->name('search');

/* ─── API ─── */
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user/permissions', [App\Http\Controllers\Api\PermissionController::class, 'getUserPermissions']);
});

/* ─── Services (public) ─── */

Route::get('/services', fn () => Inertia::render('services/index'))
    ->name('services.index');

Route::get('/services/{category:slug}/{service:slug}', function (
    ServiceCategory $category,
    Service $service,
) {
    abort_if($service->service_category_id !== $category->id, 404);

    return Inertia::render('services/service-show', [
        'category' => $category->toFrontendArray(),
        'service'  => $service->toFrontendArray(),
    ]);
})->name('services.service.show');

Route::get('/services/{category:slug}', function (ServiceCategory $category) {
    $services = $category->services()
        ->active()
        ->ordered()
        ->get()
        ->map(fn ($s) => $s->toFrontendArray());

    return Inertia::render('services/show', [
        'category' => $category->toFrontendArray(),
        'services' => $services,
    ]);
})->name('services.show');

/* ─── Providers ─── */
Route::get('/providers/guidelines', fn () => Inertia::render('providers/guidelines'))->name('providers.guidelines');
Route::get('/providers/faqs', fn () => Inertia::render('providers/faqs'))->name('providers.faqs');

Route::get('/providers/register', function () {
    return redirect()->route('register', ['intent' => 'provider']);
})->name('providers.register');

/* ─── Guides ─── */
Route::get('/guides/how-it-works', fn () => Inertia::render('guides/how-it-works'))->name('guides.how-it-works');
Route::get('/guides/safety', fn () => Inertia::render('guides/safety'))->name('guides.safety');

/* ─── Static pages ─── */
Route::get('/about', fn () => Inertia::render('about'))->name('about');

/* ─── Contact (public) ─── */

// Show the contact page
Route::get('/contact', fn () => Inertia::render('contact'))->name('contact');

// Handle contact form submission (no reCAPTCHA)
Route::post('/contact', function (Request $request) {
    $data = $request->validate([
        'name'    => ['required', 'string', 'max:255'],
        'email'   => ['required', 'email', 'max:255'],
        'phone'   => ['nullable', 'string', 'max:50'],
        'company' => ['nullable', 'string', 'max:255'],
        'subject' => ['required', 'string', 'max:255'],
        'message' => ['required', 'string', 'min:10', 'max:5000'],
        'agree'   => ['accepted'],
    ], [
        'name.required'    => 'Please enter your name.',
        'email.required'   => 'Please enter your email address.',
        'email.email'      => 'Please enter a valid email address.',
        'subject.required' => 'Please enter a subject.',
        'message.required' => 'Please write your message.',
        'message.min'      => 'Your message is too short.',
        'agree.accepted'   => 'You must agree to the Terms of Service and Privacy Policy.',
    ]);

    \App\Models\ContactSubmission::create([
        'name'       => $data['name'],
        'email'      => $data['email'],
        'phone'      => $data['phone'] ?? null,
        'company'    => $data['company'] ?? null,
        'subject'    => $data['subject'],
        'message'    => $data['message'],
        'status'     => 'new',
        'is_read'    => false,
        'replied_at' => null,
    ]);

    return back()->with('success', 'Thank you! Your message has been sent. We\'ll be in touch soon.');
})->middleware('throttle:5,1')
  ->name('contact.submit');

/* ─── Legal ─── */
Route::get('/legal/terms',      fn () => Inertia::render('legal/terms'))->name('legal.terms');
Route::get('/legal/privacy',    fn () => Inertia::render('legal/privacy'))->name('legal.privacy');
Route::get('/legal/cookies',    fn () => Inertia::render('legal/cookies'))->name('legal.cookies');
Route::get('/legal/disclaimer', fn () => Inertia::render('legal/disclaimer'))->name('legal.disclaimer');

require __DIR__.'/settings.php';