<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Http\Controllers\NewApplicationController;
use App\Http\Controllers\ReportsController;
use App\Http\Controllers\ApplicationHistoryController;
use App\Http\Controllers\BlogManagementController;
use App\Http\Controllers\ServiceManagementController;
use App\Http\Controllers\NewRequestController;
use App\Http\Controllers\ServiceRequestController;
use App\Http\Controllers\ServiceRequestHistoryController;
use App\Http\Controllers\AdvertisementController;
use App\Http\Controllers\ClientManagementController;
use App\Http\Controllers\ClientOnboardingController;
use App\Http\Controllers\ProviderManagementController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ContactMessageController;



/* ─────────────────────────────────────────────
 |  Public routes
 * ───────────────────────────────────────────── */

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

/* ─── Onboarding ─── */
Route::middleware('auth')->group(function () {
    Route::get('/onboarding/role', function (Request $request) {
        if ($request->user()->roles()->count() > 0) {
            return redirect()->route('dashboard');
        }
        return Inertia::render('onboarding/role', [
            'roles' => Role::whereIn('id', [1, 2])->select('id', 'name')->orderBy('id')->get(),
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
Route::get('/blog', function (Request $request) {
    $categorySlug = $request->query('category');
    $search       = trim((string) $request->query('q', ''));

    $query = \App\Models\Blog::query()->published()->with('category')->orderByDesc('published_at');

    if ($categorySlug) {
        $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
    }
    if ($search !== '') {
        $query->where(function ($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")->orWhere('excerpt', 'like', "%{$search}%");
        });
    }

    $blogs = $query->paginate(9)->through(fn ($b) => $b->toFrontendArray());

    $categories = \App\Models\BlogCategory::query()
        ->active()->ordered()->get()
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

Route::get('/blog/{blog:slug}', function (\App\Models\Blog $blog) {
    abort_if($blog->status !== 'published' || $blog->published_at === null, 404);
    $blog->incrementViews();

    $related = \App\Models\Blog::query()
        ->published()
        ->where('id', '!=', $blog->id)
        ->when($blog->blog_category_id, fn ($q) => $q->where('blog_category_id', $blog->blog_category_id))
        ->orderByDesc('published_at')->limit(3)->get()
        ->map(fn ($b) => $b->toFrontendArray());

    return Inertia::render('blog/show', [
        'blog'    => array_merge($blog->toFrontendArray(), [
            'content' => $blog->content,
            'tags'    => $blog->tags ?? [],
            'author'  => $blog->author ? ['name' => $blog->author->name, 'avatar' => null] : null,
        ]),
        'related' => $related,
    ]);
})->name('blog.show');

/* ─── Authenticated core ─── */
Route::middleware(['auth', 'verified', 'has.role'])->group(function () {
    Route::get('dashboard', fn () => Inertia::render('dashboard'))->name('dashboard');

    Route::get('/users', fn () => Inertia::render('users/index'))
        ->name('users.index')
        ->middleware('can:view users');
});

/* ─── Search ─── */
Route::get('/search', function (Request $request) {
    $q = trim((string) $request->query('q', ''));

    if ($q === '') return redirect()->route('services.index');

    $service = \App\Models\Service::query()
        ->active()
        ->where(fn ($query) => $query->where('title', 'like', "%{$q}%")->orWhere('description', 'like', "%{$q}%"))
        ->with('category')->orderByDesc('is_featured')->orderBy('sort_order')->first();

    if ($service) {
        return redirect()->route('services.service.show', [
            'category' => $service->category->slug,
            'service'  => $service->slug,
        ]);
    }

    $category = \App\Models\ServiceCategory::query()
        ->active()
        ->where(fn ($query) => $query->where('name', 'like', "%{$q}%")->orWhere('description', 'like', "%{$q}%"))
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
Route::get('/services', fn () => Inertia::render('services/index'))->name('services.index');

Route::get('/services/{category:slug}/{service:slug}', function (ServiceCategory $category, Service $service) {
    abort_if($service->service_category_id !== $category->id, 404);
    return Inertia::render('services/service-show', [
        'category' => $category->toFrontendArray(),
        'service'  => $service->toFrontendArray(),
    ]);
})->name('services.service.show');

Route::get('/services/{category:slug}', function (ServiceCategory $category) {
    $services = $category->services()->active()->ordered()->get()->map(fn ($s) => $s->toFrontendArray());
    return Inertia::render('services/show', [
        'category' => $category->toFrontendArray(),
        'services' => $services,
    ]);
})->name('services.show');

/* ─── Providers ─── */
Route::get('/providers/guidelines', fn () => Inertia::render('providers/guidelines'))->name('providers.guidelines');
Route::get('/providers/faqs', fn () => Inertia::render('providers/faqs'))->name('providers.faqs');
Route::get('/providers/register', fn () => redirect()->route('register', ['intent' => 'provider']))->name('providers.register');

/* ─── Guides ─── */
Route::get('/guides/how-it-works', fn () => Inertia::render('guides/how-it-works'))->name('guides.how-it-works');
Route::get('/guides/safety', fn () => Inertia::render('guides/safety'))->name('guides.safety');

/* ─── About ─── */
Route::get('/about', fn () => Inertia::render('about'))->name('about');

/* ─── Contact (public) ─── */
Route::get('/contact', fn () => Inertia::render('contact'))->name('contact');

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
})->middleware('throttle:5,1')->name('contact.submit');

/* ══════════════════════════════════════════════════════════════════
   AUTHENTICATED AREA — everything below requires auth + verified
   ══════════════════════════════════════════════════════════════════ */

Route::middleware(['auth', 'verified'])->group(function () {

    /* Notifications */
    Route::get   ('/notifications',                       [NotificationController::class, 'index'])->name('notifications.index');
    Route::get   ('/notifications/latest',                [NotificationController::class, 'latest'])->name('notifications.latest');
    Route::post  ('/notifications/read-all',              [NotificationController::class, 'markAllRead'])->name('notifications.readAll');
    Route::post  ('/notifications/{notification}/read',   [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::delete('/notifications/{notification}',        [NotificationController::class, 'destroy'])->name('notifications.destroy');

    /* Provider onboarding wizard */
    Route::prefix('new-applications')->name('new-applications.')->group(function () {
        Route::get('/',                          [NewApplicationController::class, 'index'])->name('index');
        Route::post('/step',                     [NewApplicationController::class, 'saveStep'])->name('save-step');
        Route::post('/documents',                [NewApplicationController::class, 'uploadDocument'])->name('upload-document');
        Route::delete('/documents/{document}',   [NewApplicationController::class, 'deleteDocument'])->name('delete-document');
        Route::post('/submit',                   [NewApplicationController::class, 'submit'])->name('submit');
    });

    /* Application History */
    Route::get('/application-history', [ApplicationHistoryController::class, 'index'])->name('application-history.index');

    /* Blog Management */
    Route::prefix('blog-management')->name('blog-management.')->group(function () {
        Route::get('/',            [BlogManagementController::class, 'index'])->name('index');
        Route::get('/create',      [BlogManagementController::class, 'create'])->name('create');
        Route::post('/',           [BlogManagementController::class, 'store'])->name('store');
        Route::get('/{blog}/edit', [BlogManagementController::class, 'edit'])->name('edit');
        Route::match(['put', 'post'], '/{blog}', [BlogManagementController::class, 'update'])->name('update');
        Route::delete('/{blog}',   [BlogManagementController::class, 'destroy'])->name('destroy');
    });

    /* Service Management */
    Route::prefix('service-management')->name('service-management.')->group(function () {
        Route::get('/',               [ServiceManagementController::class, 'index'])->name('index');
        Route::get('/create',         [ServiceManagementController::class, 'create'])->name('create');
        Route::post('/',              [ServiceManagementController::class, 'store'])->name('store');
        Route::get('/{service}/edit', [ServiceManagementController::class, 'edit'])->name('edit');
        Route::match(['put', 'post'], '/{service}', [ServiceManagementController::class, 'update'])->name('update');
        Route::delete('/{service}',   [ServiceManagementController::class, 'destroy'])->name('destroy');
    });

    /* Contact Messages */
    Route::prefix('contact-messages')->name('contact-messages.')->group(function () {
        Route::get('/',             [ContactMessageController::class, 'index'])->name('index');
        Route::get('/{message}',    [ContactMessageController::class, 'show'])->name('show');
        Route::match(['put', 'post'], '/{message}', [ContactMessageController::class, 'update'])->name('update');
        Route::post('/{message}/mark-read',    [ContactMessageController::class, 'markRead'])->name('mark-read');
        Route::post('/{message}/mark-replied', [ContactMessageController::class, 'markReplied'])->name('mark-replied');
        Route::post('/{message}/mark-unread',  [ContactMessageController::class, 'markUnread'])->name('mark-unread');
        Route::post('/{message}/archive',      [ContactMessageController::class, 'archive'])->name('archive');
        Route::delete('/{message}', [ContactMessageController::class, 'destroy'])->name('destroy');
    });


Route::middleware(['auth', 'verified'])
    ->prefix('client-onboarding')
    ->name('client-onboarding.')
    ->group(function () {

    // Show the onboarding form (or redirect if already applied)
    Route::get('/', [ClientOnboardingController::class, 'index'])
        ->name('index');

    // Submit the form
    Route::post('/', [ClientOnboardingController::class, 'store'])
        ->name('store');
});


Route::middleware(['auth', 'verified'])
    ->prefix('service-request')
    ->name('service-request.')
    ->group(function () {

    Route::get('/', [ServiceRequestController::class, 'index'])
        ->name('index');

    Route::get('/create', [ServiceRequestController::class, 'create'])
        ->name('create');

    Route::post('/', [ServiceRequestController::class, 'store'])
        ->name('store');

    // Static-action routes must come BEFORE the /{id} catch-all
    Route::get('/{id}/edit', [ServiceRequestController::class, 'edit'])
        ->name('edit');
    Route::put('/{id}', [ServiceRequestController::class, 'update'])
        ->name('update');
    Route::post('/{id}/submit', [ServiceRequestController::class, 'submit'])
        ->name('submit');
    Route::post('/{id}/cancel', [ServiceRequestController::class, 'cancel'])
        ->name('cancel');

    Route::get('/{id}', [ServiceRequestController::class, 'show'])
        ->name('show');
});





Route::middleware(['auth', 'verified'])
    ->prefix('new-request')
    ->name('new-request.')
    ->group(function () {

    Route::get('/', [NewRequestController::class, 'index'])
        ->name('index');

    Route::get('/{id}', [NewRequestController::class, 'show'])
        ->name('show');

    Route::post('/{id}/start-review', [NewRequestController::class, 'startReview'])
        ->name('start-review');

    Route::post('/{id}/approve', [NewRequestController::class, 'approve'])
        ->name('approve');

    Route::post('/{id}/reject', [NewRequestController::class, 'reject'])
        ->name('reject');

    Route::post('/{id}/complete', [NewRequestController::class, 'complete'])
        ->name('complete');

    Route::post('/{id}/assign', [NewRequestController::class, 'assign'])
        ->name('assign');

    Route::post('/{id}/notes', [NewRequestController::class, 'updateNotes'])
        ->name('notes');
});



    /* Service Request History */
    Route::get('/service-request-history', [ServiceRequestHistoryController::class, 'index'])->name('service-request-history.index');

    /* Advertisement */
    Route::get('/advertisement', [AdvertisementController::class, 'index'])->name('advertisement.index');

    /* Reports */
    Route::get('/reports', [ReportsController::class, 'index'])->name('reports.index');



Route::middleware(['auth', 'verified'])
    ->prefix('client-management')
    ->name('client-management.')
    ->group(function () {

    Route::get('/', [ClientManagementController::class, 'index'])
        ->name('index');
        // ->middleware('permission:client management');    // uncomment later

    Route::get('/{id}', [ClientManagementController::class, 'show'])
        ->name('show');

    Route::post('/{id}/approve', [ClientManagementController::class, 'approve'])
        ->name('approve');

    Route::post('/{id}/reject', [ClientManagementController::class, 'reject'])
        ->name('reject');

    Route::post('/{id}/notes', [ClientManagementController::class, 'updateNotes'])
        ->name('notes');
});

    /* ─── Provider Management (TOLO admin) ─── */
    Route::prefix('provider-management')->name('provider-management.')->group(function () {
        Route::get('/',                    [ProviderManagementController::class, 'index'])->name('index');
        Route::get('/{provider}',          [ProviderManagementController::class, 'show'])->name('show');
        Route::post('/{provider}/approve', [ProviderManagementController::class, 'approve'])->name('approve');
        Route::post('/{provider}/reject',  [ProviderManagementController::class, 'reject'])->name('reject');
        Route::match(['put', 'post'], '/{provider}', [ProviderManagementController::class, 'update'])->name('update');
        Route::delete('/{provider}',       [ProviderManagementController::class, 'destroy'])->name('destroy');

        Route::get('/documents/{document}/preview', function (\App\Models\ProviderDocument $document) {
            abort_unless(
                $document->provider?->user_id === auth()->id() || auth()->user()->can('manage providers'),
                403
            );
            abort_unless(file_exists(storage_path('app/' . $document->file_path)), 404);
            return response()->file(storage_path('app/' . $document->file_path));
        })->name('documents.preview');
    });
});

/* ─── Legal ─── */
Route::get('/legal/terms',      fn () => Inertia::render('legal/terms'))->name('legal.terms');
Route::get('/legal/privacy',    fn () => Inertia::render('legal/privacy'))->name('legal.privacy');
Route::get('/legal/cookies',    fn () => Inertia::render('legal/cookies'))->name('legal.cookies');
Route::get('/legal/disclaimer', fn () => Inertia::render('legal/disclaimer'))->name('legal.disclaimer');

require __DIR__.'/settings.php';