<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use App\Models\Blog;
use App\Models\Advertisement;
use App\Models\ServiceCategory;
use App\Models\NewsPost;
use App\Models\ProviderCustomService;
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
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Auth\OtpAuthController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AllJobsController;
use App\Http\Controllers\ToloRevenueController;
use App\Http\Controllers\ProviderPayoutController;
use App\Http\Controllers\WalletTopupController;
use App\Http\Controllers\PortfolioManagementController;
use App\Http\Controllers\CustomerSupportController;
use App\Http\Controllers\MyTicketsController;
use App\Http\Controllers\EmergencyIncidentController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\SubscriptionPaymentController;
use App\Http\Controllers\ToloNewsController;




/* ══════════════════════════════════════════════════════════════════
   ADMIN — TOLO NEWS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage tolo news'])
    ->prefix('tolo-news')->name('tolo-news.')->group(function () {
        Route::get('/',              [ToloNewsController::class, 'index'])->name('index');
        Route::post('/',             [ToloNewsController::class, 'store'])->name('store');
        Route::put('/{news}',        [ToloNewsController::class, 'update'])->name('update');
        Route::put('/{news}/publish',[ToloNewsController::class, 'publish'])->name('publish');
        Route::delete('/{news}',     [ToloNewsController::class, 'destroy'])->name('destroy');
    });

/* ══════════════════════════════════════════════════════════════════
   SUBSCRIPTION PAYMENTS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage subscription payments'])->group(function () {
    Route::get('/subscription-payments', [SubscriptionPaymentController::class, 'index'])
        ->name('subscription-payments.index');

    Route::put('/subscription-payments/{payment}/approve', [SubscriptionPaymentController::class, 'approve'])
        ->name('subscription-payments.approve');

    Route::put('/subscription-payments/{payment}/reject', [SubscriptionPaymentController::class, 'reject'])
        ->name('subscription-payments.reject');
});

/* ══════════════════════════════════════════════════════════════════
   TRANSACTIONS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:view transactions'])->group(function () {
    Route::get('/transactions', [TransactionController::class, 'index'])
        ->name('transactions.index');

    Route::get('/transactions/export', [TransactionController::class, 'export'])
        ->name('transactions.export');
});

/* ══════════════════════════════════════════════════════════════════
   EMERGENCY INCIDENTS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage emergency incidents'])->group(function () {
    Route::get('/emergency-incidents', [EmergencyIncidentController::class, 'index'])
        ->name('emergency-incidents.index');

    Route::get('/emergency-incidents/{incident}', [EmergencyIncidentController::class, 'show'])
        ->name('emergency-incidents.show');

    Route::put('/emergency-incidents/{incident}/status',   [EmergencyIncidentController::class, 'updateStatus'])->name('emergency-incidents.status');
    Route::put('/emergency-incidents/{incident}/priority', [EmergencyIncidentController::class, 'updatePriority'])->name('emergency-incidents.priority');
    Route::put('/emergency-incidents/{incident}/notes',    [EmergencyIncidentController::class, 'updateNotes'])->name('emergency-incidents.notes');
    Route::put('/emergency-incidents/{incident}/resolve',  [EmergencyIncidentController::class, 'resolve'])->name('emergency-incidents.resolve');
});

/* ══════════════════════════════════════════════════════════════════
   CUSTOMER SUPPORT — customer-facing (no permission) + admin (gated)
   ══════════════════════════════════════════════════════════════════ */

/* Customer's own tickets — any authenticated user */
Route::middleware(['auth'])->group(function () {
    Route::get('/my-tickets',              [MyTicketsController::class, 'index'])->name('my-tickets.index');
    Route::get('/my-tickets/create',       [MyTicketsController::class, 'create'])->name('my-tickets.create');
    Route::post('/my-tickets',             [MyTicketsController::class, 'store'])->name('my-tickets.store');
    Route::get('/my-tickets/{ticket}',     [MyTicketsController::class, 'show'])->name('my-tickets.show');
    Route::put('/my-tickets/{ticket}',     [MyTicketsController::class, 'update'])->name('my-tickets.update');
    Route::delete('/my-tickets/{ticket}',  [MyTicketsController::class, 'destroy'])->name('my-tickets.destroy');
});

/* Admin support inbox */
Route::middleware(['auth', 'permission:manage customer support'])->group(function () {
    Route::get('/customer-support', [CustomerSupportController::class, 'index'])->name('customer-support.index');
    Route::get('/customer-support/{ticket}', [CustomerSupportController::class, 'show'])->name('customer-support.show');
    Route::put('/customer-support/{ticket}/reply',    [CustomerSupportController::class, 'reply'])->name('customer-support.reply');
    Route::put('/customer-support/{ticket}/status',   [CustomerSupportController::class, 'updateStatus'])->name('customer-support.status');
    Route::put('/customer-support/{ticket}/priority', [CustomerSupportController::class, 'updatePriority'])->name('customer-support.priority');
    Route::put('/customer-support/{ticket}/assign',   [CustomerSupportController::class, 'assign'])->name('customer-support.assign');
});

/* ══════════════════════════════════════════════════════════════════
   PORTFOLIO MANAGEMENT
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage portfolio'])->group(function () {
    Route::get('/portfolio-management', [PortfolioManagementController::class, 'index'])
        ->name('portfolio-management.index');

    Route::put('/portfolio-management/{portfolio}/approve', [PortfolioManagementController::class, 'approve'])
        ->name('portfolio-management.approve');

    Route::put('/portfolio-management/{portfolio}/reject', [PortfolioManagementController::class, 'reject'])
        ->name('portfolio-management.reject');

    Route::put('/portfolio-management/{portfolio}/verify', [PortfolioManagementController::class, 'verify'])
        ->name('portfolio-management.verify');
});

/* ══════════════════════════════════════════════════════════════════
   WALLET TOPUPS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage wallet topups'])->group(function () {
    Route::get('/wallet-topups', [WalletTopupController::class, 'index'])
        ->name('wallet-topups.index');

    Route::put('/wallet-topups/{topUp}/approve', [WalletTopupController::class, 'approve'])
        ->name('wallet-topups.approve');

    Route::put('/wallet-topups/{topUp}/reject', [WalletTopupController::class, 'reject'])
        ->name('wallet-topups.reject');
});

/* ══════════════════════════════════════════════════════════════════
   PROVIDER PAYOUTS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage provider payouts'])->group(function () {
    Route::get('/provider-payouts', [ProviderPayoutController::class, 'index'])
        ->name('provider-payouts.index');

    Route::put('/provider-payouts/{user}/mark-paid', [ProviderPayoutController::class, 'markPaid'])
        ->name('provider-payouts.mark-paid');
});

/* ══════════════════════════════════════════════════════════════════
   TOLO REVENUE
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:view tolo revenue'])->group(function () {
    Route::get('/tolo-revenue', [ToloRevenueController::class, 'index'])
        ->name('tolo-revenue.index');

    Route::get('/tolo-revenue/export', [ToloRevenueController::class, 'export'])
        ->name('tolo-revenue.export');
});

/* ══════════════════════════════════════════════════════════════════
   ANALYTICS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:view analytics'])->group(function () {
    Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
});

/* ══════════════════════════════════════════════════════════════════
   ALL JOBS
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:view all jobs'])->group(function () {
    Route::get('/all-jobs',       [AllJobsController::class, 'index'])->name('all-jobs.index');
    Route::get('/all-jobs/{job}', [AllJobsController::class, 'show'])->name('all-jobs.show');

    Route::put('/all-jobs/{job}/status',   [AllJobsController::class, 'updateStatus'])->name('all-jobs.status');
    Route::put('/all-jobs/{job}/reassign', [AllJobsController::class, 'reassign'])->name('all-jobs.reassign');
    Route::put('/all-jobs/{job}/cancel',   [AllJobsController::class, 'cancel'])->name('all-jobs.cancel');
});

/* ══════════════════════════════════════════════════════════════════
   AUTH — EMAIL OTP
   ══════════════════════════════════════════════════════════════════ */
Route::middleware('guest')->group(function () {
    Route::get('/login', [OtpAuthController::class, 'showLogin'])->name('login');
    Route::post('/login/otp', [OtpAuthController::class, 'requestOtp'])
        ->middleware('throttle:5,1')
        ->name('otp.request');

    Route::get('/register', [OtpAuthController::class, 'showRegister'])->name('register');
    Route::post('/register/otp', [OtpAuthController::class, 'requestRegisterOtp'])
        ->middleware('throttle:5,1')
        ->name('register.otp.request');

    Route::get('/login/verify', [OtpAuthController::class, 'showVerify'])
        ->name('otp.verify.show');
    Route::post('/login/verify', [OtpAuthController::class, 'verify'])
        ->middleware('throttle:10,1')
        ->name('otp.verify');
});

Route::post('/logout', [OtpAuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

/* ══════════════════════════════════════════════════════════════════
   PUBLIC ROUTES
   ══════════════════════════════════════════════════════════════════ */

Route::get('/ad/{advertisement}/click', [AdvertisementController::class, 'click'])
    ->name('advertisement.click');

Route::get('/', function () {
    $partners = \App\Models\Partner::query()
        ->active()->ordered()->get()
        ->map(fn ($p) => $p->toFrontendArray());

    $latestNews = NewsPost::query()
        ->where('status', 'published')
        ->whereNotNull('published_at')
        ->where('published_at', '<=', now())
        ->where(function ($q) {
            $q->whereNull('expires_at')
              ->orWhere('expires_at', '>', now());
        })
        ->orderByDesc('pin_to_home')
        ->orderByDesc('published_at')
        ->limit(3)
        ->get()
        ->map(fn ($p) => [
            'id'                => $p->id,
            'title'             => $p->title,
            'category'          => $p->category,
            'short_description' => $p->short_description,
            'banner_url'        => $p->banner_path ?? null,
            'pin_to_home'       => (bool) ($p->pin_to_home ?? false),
            'published_at'      => $p->published_at?->toIso8601String(),
        ]);

    $latestBlogs = Blog::query()
        ->published()->orderByDesc('published_at')->limit(3)->get()
        ->map(fn ($b) => $b->toFrontendArray());

    $categories = ServiceCategory::query()
        ->orderBy('name')
        ->get()
        ->map(fn ($c) => [
            'id'            => $c->id,
            'name'          => $c->name,
            'slug'          => $c->slug ?? \Illuminate\Support\Str::slug($c->name),
            'description'   => $c->description,
            'image'         => $c->image_path
                ? url(\Illuminate\Support\Facades\Storage::disk('public')->url($c->image_path))
                : null,
            'service_count' => $c->providerServices()->where('is_active', true)->count(),
        ]);

    $topAd = Advertisement::query()
        ->forPlacement('home_top')
        ->priorityOrdered()
        ->first();
    if ($topAd) $topAd->recordImpression();

    $midAd = Advertisement::query()
        ->forPlacement('home_bottom')
        ->priorityOrdered()
        ->when($topAd, fn ($q) => $q->where('id', '!=', $topAd->id))
        ->first();
    if ($midAd) $midAd->recordImpression();

    $featuredAds = Advertisement::query()
        ->whereIn('placement', ['home_top', 'home_bottom'])
        ->whereIn('boost_tier', ['top_banner', 'premium', 'featured'])
        ->whereIn('status', ['active', 'approved'])
        ->priorityOrdered()
        ->limit(6)
        ->get()
        ->map(fn ($a) => $a->toFrontendArray())
        ->all();

    return Inertia::render('welcome', [
        'partners'    => $partners,
        'latestBlogs' => $latestBlogs,
        'categories'  => $categories,
        'topAd'       => $topAd?->toFrontendArray(),
        'midAd'       => $midAd?->toFrontendArray(),
        'featuredAds' => $featuredAds,
        'bottomAd'    => null,
        'latestNews'  => $latestNews,
    ]);
})->name('home');

/* ══════════════════════════════════════════════════════════════════
   ADS PAGES
   ══════════════════════════════════════════════════════════════════ */
Route::get('/ads', function () {
    $ads = Advertisement::query()
        ->whereIn('status', ['active', 'approved'])
        ->priorityOrdered()
        ->with('user:id,full_name,nickname,email,avatar_path,avatar_emoji')
        ->paginate(12)
        ->through(fn ($ad) => $ad->toFrontendArray());

    return Inertia::render('ads/index', ['ads' => $ads]);
})->name('ads.index');

Route::get('/ads/{advertisement}', function (Advertisement $advertisement) {
    $viewerId = auth()->id();
    $isOwner  = $viewerId && $viewerId === $advertisement->user_id;
    $isAdmin  = auth()->check() && method_exists(auth()->user(), 'hasRole')
        ? auth()->user()->hasRole('admin')
        : false;

    abort_unless(
        in_array($advertisement->status, ['active', 'approved'], true) || $isOwner || $isAdmin,
        404
    );

    $advertisement->recordImpression();
    $advertisement->load(['user']);

    $related = Advertisement::query()
        ->whereIn('status', ['active', 'approved'])
        ->when($advertisement->category, fn ($q) => $q->where('category', $advertisement->category))
        ->where('id', '!=', $advertisement->id)
        ->priorityOrdered()
        ->limit(3)
        ->get()
        ->map(fn ($a) => $a->toFrontendArray())
        ->all();

    return Inertia::render('ads/show', [
        'ad'      => $advertisement->toFrontendArray(),
        'related' => $related,
    ]);
})->name('ads.show');

/* ══════════════════════════════════════════════════════════════════
   NEWS — PUBLIC INDEX (Option B — link by id)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/news', function (Request $request) {
    $categorySlug = $request->query('category');
    $search       = trim((string) $request->query('q', ''));

    $query = NewsPost::query()
        ->where('status', 'published')
        ->whereNotNull('published_at')
        ->where('published_at', '<=', now())
        ->where(function ($q) {
            $q->whereNull('expires_at')
              ->orWhere('expires_at', '>', now());
        })
        ->orderByDesc('pin_to_home')
        ->orderByDesc('published_at');

    if ($categorySlug) {
        $query->where('category', $categorySlug);
    }

    if ($search !== '') {
        $query->where(function ($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")
              ->orWhere('short_description', 'like', "%{$search}%")
              ->orWhere('content', 'like', "%{$search}%");
        });
    }

    $posts = $query->paginate(9)->through(fn ($p) => [
        'id'                => $p->id,
        'title'             => $p->title,
        'category'          => $p->category,
        'short_description' => $p->short_description,
        'priority'          => $p->priority ?? 'normal',
        'banner_url'        => $p->banner_path ?? null,
        'pin_to_home'       => (bool) ($p->pin_to_home ?? false),
        'published_at'      => $p->published_at?->toIso8601String(),
    ]);

    $categories = NewsPost::query()
        ->where('status', 'published')
        ->whereNotNull('category')
        ->where('category', '!=', '')
        ->select('category')
        ->selectRaw('COUNT(*) as count')
        ->groupBy('category')
        ->orderBy('category')
        ->get()
        ->map(fn ($row) => [
            'slug'  => \Illuminate\Support\Str::slug($row->category),
            'name'  => $row->category,
            'count' => (int) $row->count,
        ]);

    return Inertia::render('news/index', [
        'posts'          => $posts,
        'categories'     => $categories,
        'activeCategory' => $categorySlug,
        'search'         => $search,
    ]);
})->name('news.index');

/* ══════════════════════════════════════════════════════════════════
   NEWS — PUBLIC SHOW (Option B — bind by id)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/news/{news}', function (NewsPost $news) {
    abort_unless(
        $news->status === 'published'
        && $news->published_at
        && $news->published_at <= now()
        && (! $news->expires_at || $news->expires_at > now()),
        404
    );

    try {
        $news->increment('view_count');
    } catch (\Throwable) {}

    $related = NewsPost::query()
        ->where('status', 'published')
        ->where('id', '!=', $news->id)
        ->when($news->category, fn ($q) => $q->where('category', $news->category))
        ->whereNotNull('published_at')
        ->orderByDesc('published_at')
        ->limit(3)
        ->get()
        ->map(fn ($p) => [
            'id'                => $p->id,
            'title'             => $p->title,
            'category'          => $p->category,
            'short_description' => $p->short_description,
            'banner_url'        => $p->banner_path ?? null,
            'published_at'      => $p->published_at?->toIso8601String(),
        ]);

    return Inertia::render('news/show', [
        'post' => [
            'id'                => $news->id,
            'title'             => $news->title,
            'category'          => $news->category,
            'short_description' => $news->short_description,
            'content'           => $news->content,
            'banner_url'        => $news->banner_path ?? null,
            'gallery'           => is_array($news->gallery_paths ?? null)
                ? $news->gallery_paths
                : (json_decode($news->gallery_paths ?? '[]', true) ?: []),
            'video_url'         => $news->video_path ?? null,
            'priority'          => $news->priority ?? 'normal',
            'pin_to_home'       => (bool) ($news->pin_to_home ?? false),
            'published_at'      => $news->published_at?->toIso8601String(),
            'author_name'       => 'TOLO Team',
        ],
        'related' => $related,
    ]);
})->name('news.show');

/* ══════════════════════════════════════════════════════════════════
   BLOG — INDEX
   ══════════════════════════════════════════════════════════════════ */
Route::get('/blog', function (Request $request) {
    $categorySlug = $request->query('category');
    $search       = trim((string) $request->query('q', ''));

    $query = Blog::query()
        ->with('author')
        ->published()
        ->orderByDesc('published_at');

    if ($categorySlug) {
        $query->forCategorySlug($categorySlug);
    }

    if ($search !== '') {
        $query->where(function ($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")
              ->orWhere('short_description', 'like', "%{$search}%");
        });
    }

    $blogs = $query->paginate(9)->through(fn ($b) => $b->toFrontendArray());

    $categories = Blog::query()
        ->published()
        ->select('category')
        ->selectRaw('COUNT(*) as count')
        ->whereNotNull('category')
        ->where('category', '!=', '')
        ->groupBy('category')
        ->orderBy('category')
        ->get()
        ->map(fn ($row) => [
            'id'    => \Illuminate\Support\Str::slug($row->category),
            'slug'  => \Illuminate\Support\Str::slug($row->category),
            'name'  => $row->category,
            'count' => (int) $row->count,
        ]);

    $topAd = Advertisement::query()
        ->forPlacement('blog_top')
        ->priorityOrdered()
        ->first();
    if ($topAd) $topAd->recordImpression();

    return Inertia::render('blog/index', [
        'blogs'          => $blogs,
        'categories'     => $categories,
        'activeCategory' => $categorySlug,
        'search'         => $search,
        'topAd'          => $topAd?->toFrontendArray(),
    ]);
})->name('blog.index');

/* ══════════════════════════════════════════════════════════════════
   BLOG — SHOW
   ══════════════════════════════════════════════════════════════════ */
Route::get('/blog/{slug}', function (string $slug) {
    if (! preg_match('/-(\d+)$/', $slug, $m)) {
        abort(404);
    }

    $id = (int) $m[1];

    $blog = Blog::with('author')
        ->published()
        ->findOrFail($id);

    $blog->increment('view_count');

    $related = Blog::query()
        ->published()
        ->where('id', '!=', $blog->id)
        ->when($blog->category, fn ($q) => $q->where('category', $blog->category))
        ->orderByDesc('published_at')
        ->limit(3)
        ->get()
        ->map(fn ($b) => $b->toFrontendArray());

    $sideAd = Advertisement::query()
        ->forPlacement('sidebar')
        ->priorityOrdered()
        ->first();
    if ($sideAd) $sideAd->recordImpression();

    return Inertia::render('blog/show', [
        'blog'    => $blog->toDetailArray(),
        'related' => $related,
        'sideAd'  => $sideAd?->toFrontendArray(),
    ]);
})->name('blog.show');
/* ══════════════════════════════════════════════════════════════════
   SEARCH (public)
   Redirects to the services index with the query preserved so the
   user actually sees their search results.
   ══════════════════════════════════════════════════════════════════ */
Route::get('/search', function (Request $request) {
    $q = trim((string) $request->query('q', ''));

    // Empty query → just show all services.
    if ($q === '') {
        return redirect()->route('services.index');
    }

    // Preserve the query so services.index can filter by it.
    return redirect()->route('services.index', ['q' => $q]);
})->name('search');

/* ══════════════════════════════════════════════════════════════════
   SERVICES (public)
   Accepts an optional ?q= to filter categories by name/description.
   ══════════════════════════════════════════════════════════════════ */
Route::get('/services', function (Request $request) {
    $q = trim((string) $request->query('q', ''));

    $categoriesQuery = ServiceCategory::query()->orderBy('name');

    // When searching, only return categories matching the query.
    if ($q !== '') {
        $categoriesQuery->where(function ($query) use ($q) {
            $query->where('name', 'like', "%{$q}%")
                  ->orWhere('description', 'like', "%{$q}%");
        });
    }

    $categories = $categoriesQuery
        ->get()
        ->map(fn ($c) => [
            'id'            => $c->id,
            'name'          => $c->name,
            'slug'          => $c->slug ?? \Illuminate\Support\Str::slug($c->name),
            'description'   => $c->description,
            'image'         => $c->image_path
                ? url(\Illuminate\Support\Facades\Storage::disk('public')->url($c->image_path))
                : null,
            'service_count' => $c->providerServices()->where('is_active', true)->count(),
        ]);

    $topAd = Advertisement::query()
        ->forPlacement('services_top')
        ->priorityOrdered()
        ->first();
    if ($topAd) $topAd->recordImpression();

    return Inertia::render('services/index', [
        'categories' => $categories,
        'topAd'      => $topAd?->toFrontendArray(),
        'search'     => $q,   // pass through so the UI can reflect it
    ]);
})->name('services.index');

/* ══════════════════════════════════════════════════════════════════
   SERVICES (public)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/services', function () {
    $categories = ServiceCategory::query()
        ->orderBy('name')
        ->get()
        ->map(fn ($c) => [
            'id'            => $c->id,
            'name'          => $c->name,
            'slug'          => $c->slug ?? \Illuminate\Support\Str::slug($c->name),
            'description'   => $c->description,
            'image'         => $c->image_path
                ? url(\Illuminate\Support\Facades\Storage::disk('public')->url($c->image_path))
                : null,
            'service_count' => $c->providerServices()->where('is_active', true)->count(),
        ]);

    $topAd = Advertisement::query()
        ->forPlacement('services_top')
        ->priorityOrdered()
        ->first();
    if ($topAd) $topAd->recordImpression();

    return Inertia::render('services/index', [
        'categories' => $categories,
        'topAd'      => $topAd?->toFrontendArray(),
    ]);
})->name('services.index');

Route::get('/services/{category:slug}', function (ServiceCategory $category) {
    $services = ProviderCustomService::query()
        ->where('category_id', $category->id)
        ->where('is_active', true)
        ->with(['user:id,full_name,nickname,email,phone,avatar_path,avatar_emoji'])
        ->latest()
        ->get()
        ->map(fn (ProviderCustomService $s) => $s->toPublicArray())
        ->all();

    return Inertia::render('services/show', [
        'category' => [
            'id'          => $category->id,
            'name'        => $category->name,
            'slug'        => $category->slug ?? \Illuminate\Support\Str::slug($category->name),
            'description' => $category->description,
            'image'       => $category->image_path
                ? url(\Illuminate\Support\Facades\Storage::disk('public')->url($category->image_path))
                : null,
        ],
        'services' => $services,
    ]);
})->name('services.show');

/* ══════════════════════════════════════════════════════════════════
   PROVIDERS / GUIDES / ABOUT / CONTACT (public)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/providers/guidelines', fn () => Inertia::render('providers/guidelines'))->name('providers.guidelines');
Route::get('/providers/faqs',       fn () => Inertia::render('providers/faqs'))->name('providers.faqs');
Route::get('/providers/register',   fn () => redirect()->route('register'))->name('providers.register');

Route::get('/guides/how-it-works', fn () => Inertia::render('guides/how-it-works'))->name('guides.how-it-works');
Route::get('/guides/safety',       fn () => Inertia::render('guides/safety'))->name('guides.safety');
Route::get('/about',               fn () => Inertia::render('about'))->name('about');

Route::get('/contact',  [ContactController::class, 'show'])->name('contact');
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('contact.submit');

/* ══════════════════════════════════════════════════════════════════
   API (Sanctum)
   ══════════════════════════════════════════════════════════════════ */
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user/permissions', [App\Http\Controllers\Api\PermissionController::class, 'getUserPermissions']);
});

/* ══════════════════════════════════════════════════════════════════
   AUTHENTICATED AREA (general — dashboard + notifications)
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/',                     [NotificationController::class, 'index'])->name('index');
        Route::get('/latest',               [NotificationController::class, 'latest'])->name('latest');
        Route::post('/read-all',            [NotificationController::class, 'markAllRead'])->name('readAll');
        Route::post('/{notification}/read', [NotificationController::class, 'markRead'])->name('read');
        Route::delete('/{notification}',    [NotificationController::class, 'destroy'])->name('destroy');
    });

    /* ─── New Applications ─── */
    Route::prefix('new-applications')->name('new-applications.')
        ->middleware('permission:view new applications')
        ->group(function () {
            Route::get('/',                        [NewApplicationController::class, 'index'])->name('index');
            Route::get('/status',                  [NewApplicationController::class, 'status'])->name('status');
            Route::post('/step',                   [NewApplicationController::class, 'saveStep'])->name('save-step');
            Route::post('/documents',              [NewApplicationController::class, 'uploadDocument'])->name('upload-document');
            Route::delete('/documents/{document}', [NewApplicationController::class, 'deleteDocument'])->name('delete-document');
            Route::post('/submit',                 [NewApplicationController::class, 'submit'])->name('submit');
        });

    /* ─── Application History ─── */
    Route::get('/application-history', [ApplicationHistoryController::class, 'index'])
        ->middleware('permission:view new applications')
        ->name('application-history.index');

    /* ─── Blog Management ─── */
    Route::prefix('blog-management')->name('blog-management.')
        ->middleware('permission:manage blog')
        ->group(function () {
            Route::get('/',            [BlogManagementController::class, 'index'])->name('index');
            Route::get('/create',      [BlogManagementController::class, 'create'])->name('create');
            Route::post('/',           [BlogManagementController::class, 'store'])->name('store');
            Route::get('/{blog}/edit', [BlogManagementController::class, 'edit'])->name('edit');
            Route::match(['post', 'put'], '/{blog}', [BlogManagementController::class, 'update'])->name('update');
            Route::delete('/{blog}',   [BlogManagementController::class, 'destroy'])->name('destroy');
        });

    /* ─── Provider Services ─── */
    Route::prefix('provider-services')->name('provider-services.')
        ->middleware('permission:manage services')
        ->group(function () {
            Route::get('/',               [ServiceManagementController::class, 'index'])->name('index');
            Route::get('/create',         [ServiceManagementController::class, 'create'])->name('create');
            Route::post('/',              [ServiceManagementController::class, 'store'])->name('store');
            Route::get('/{service}/edit', [ServiceManagementController::class, 'edit'])->name('edit');
            Route::match(['put', 'post'], '/{service}', [ServiceManagementController::class, 'update'])->name('update');
            Route::delete('/{service}',   [ServiceManagementController::class, 'destroy'])->name('destroy');
        });

    /* ─── Contact Messages ─── */
    Route::prefix('contact-messages')->name('contact-messages.')
        ->middleware('permission:view contact messages')
        ->group(function () {
            Route::get('/',             [ContactMessageController::class, 'index'])->name('index');
            Route::get('/{message}',    [ContactMessageController::class, 'show'])->name('show');
            Route::match(['put', 'post'], '/{message}', [ContactMessageController::class, 'update'])->name('update');
            Route::post('/{message}/mark-read',    [ContactMessageController::class, 'markRead'])->name('mark-read');
            Route::post('/{message}/mark-replied', [ContactMessageController::class, 'markReplied'])->name('mark-replied');
            Route::post('/{message}/mark-unread',  [ContactMessageController::class, 'markUnread'])->name('mark-unread');
            Route::post('/{message}/archive',      [ContactMessageController::class, 'archive'])->name('archive');
            Route::post('/{message}/reply',        [ContactMessageController::class, 'reply'])->name('reply');
            Route::post('/{message}/mark-spam',    [ContactMessageController::class, 'markSpam'])->name('mark-spam');
            Route::delete('/{message}',            [ContactMessageController::class, 'destroy'])->name('destroy');
        });

    /* ─── Client Onboarding ─── */
    Route::prefix('client-onboarding')->name('client-onboarding.')
        ->middleware('permission:manage client onboarding')
        ->group(function () {
            Route::get('/',           [ClientOnboardingController::class, 'index'])->name('index');
            Route::post('/save-step', [ClientOnboardingController::class, 'saveStep'])->name('save-step');
            Route::post('/',          [ClientOnboardingController::class, 'store'])->name('store');
        });

    /* ─── Service Request ─── */
    Route::prefix('service-request')->name('service-request.')
        ->middleware('permission:service requests')
        ->group(function () {
            Route::get('/',             [ServiceRequestController::class, 'index'])->name('index');
            Route::get('/create',       [ServiceRequestController::class, 'create'])->name('create');
            Route::post('/',            [ServiceRequestController::class, 'store'])->name('store');
            Route::get('/{id}/edit',    [ServiceRequestController::class, 'edit'])->name('edit');
            Route::put('/{id}',         [ServiceRequestController::class, 'update'])->name('update');
            Route::post('/{id}/submit', [ServiceRequestController::class, 'submit'])->name('submit');
            Route::post('/{id}/cancel', [ServiceRequestController::class, 'cancel'])->name('cancel');
            Route::get('/{id}',         [ServiceRequestController::class, 'show'])->name('show');
        });

    /* ─── New Request ─── */
    Route::prefix('new-request')->name('new-request.')
        ->middleware('permission:create service request')
        ->group(function () {
            Route::get('/',                   [NewRequestController::class, 'index'])->name('index');
            Route::get('/{id}',               [NewRequestController::class, 'show'])->name('show');
            Route::post('/{id}/start-review', [NewRequestController::class, 'startReview'])->name('start-review');
            Route::post('/{id}/approve',      [NewRequestController::class, 'approve'])->name('approve');
            Route::post('/{id}/reject',       [NewRequestController::class, 'reject'])->name('reject');
            Route::post('/{id}/complete',     [NewRequestController::class, 'complete'])->name('complete');
            Route::post('/{id}/assign',       [NewRequestController::class, 'assign'])->name('assign');
            Route::post('/{id}/notes',        [NewRequestController::class, 'updateNotes'])->name('notes');
        });

    /* ─── Service Request History ─── */
    Route::get('/service-request-history', [ServiceRequestHistoryController::class, 'index'])
        ->middleware('permission:manage service requests')
        ->name('service-request-history.index');

    /* ─── Reports ─── */
    Route::get('/reports', [ReportsController::class, 'index'])
        ->middleware('permission:view reports')
        ->name('reports.index');

    /* ─── Advertisement Management ─── */
    Route::prefix('advertisement')->name('advertisement.')
        ->middleware('permission:manage advertisements')
        ->group(function () {
            Route::get('/',                     [AdvertisementController::class, 'index'])->name('index');
            Route::get('/create',               [AdvertisementController::class, 'create'])->name('create');
            Route::post('/',                    [AdvertisementController::class, 'store'])->name('store');
            Route::get('/{advertisement}',      [AdvertisementController::class, 'show'])->name('show');
            Route::get('/{advertisement}/edit', [AdvertisementController::class, 'edit'])->name('edit');
            Route::match(['put', 'post'], '/{advertisement}', [AdvertisementController::class, 'update'])->name('update');
            Route::delete('/{advertisement}',   [AdvertisementController::class, 'destroy'])->name('destroy');
            Route::post('/{advertisement}/approve',      [AdvertisementController::class, 'approve'])->name('approve');
            Route::post('/{advertisement}/reject',       [AdvertisementController::class, 'reject'])->name('reject');
            Route::post('/{advertisement}/pause',        [AdvertisementController::class, 'pause'])->name('pause');
            Route::post('/{advertisement}/resume',       [AdvertisementController::class, 'resume'])->name('resume');
            Route::post('/{advertisement}/feature',      [AdvertisementController::class, 'feature'])->name('feature');
            Route::put('/{advertisement}/notes',         [AdvertisementController::class, 'updateNotes'])->name('notes');
            Route::post('/bulk/approve',   [AdvertisementController::class, 'bulkApprove'])->name('bulk.approve');
            Route::post('/bulk/reject',    [AdvertisementController::class, 'bulkReject'])->name('bulk.reject');
            Route::post('/bulk/destroy',   [AdvertisementController::class, 'bulkDestroy'])->name('bulk.destroy');
        });

    /* ─── Users ─── */
    Route::get('/users', fn () => Inertia::render('users/index'))
        ->name('users.index')
        ->middleware('permission:view users');
});

/* ══════════════════════════════════════════════════════════════════
   PROVIDER MANAGEMENT
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage providers'])->group(function () {
    Route::get('/provider-management', [ProviderManagementController::class, 'index'])
        ->name('provider-management.index');

    Route::get('/provider-management/documents/{document}/preview', [ProviderManagementController::class, 'preview'])
        ->name('provider-management.preview');

    Route::put('/provider-management/documents/{document}/approve', [ProviderManagementController::class, 'approve'])
        ->name('provider-management.documents.approve');

    Route::put('/provider-management/documents/{document}/reject', [ProviderManagementController::class, 'reject'])
        ->name('provider-management.documents.reject');

    Route::put('/provider-management/users/{user}/toggle-featured', [ProviderManagementController::class, 'toggleFeatured'])
        ->name('provider-management.users.toggle-featured');

    Route::put('/provider-management/users/{user}/toggle-verified', [ProviderManagementController::class, 'toggleVerified'])
        ->name('provider-management.users.toggle-verified');
});

/* ══════════════════════════════════════════════════════════════════
   CLIENT MANAGEMENT
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage clients'])->group(function () {
    Route::get('/client-management', [ClientManagementController::class, 'index'])
        ->name('client-management.index');

    // Individual Client Documents
    Route::get('/client-management/documents/{document}/preview', [ClientManagementController::class, 'preview'])
        ->name('client-management.preview');

    Route::put('/client-management/documents/{document}/approve', [ClientManagementController::class, 'approve'])
        ->name('client-management.documents.approve');

    Route::put('/client-management/documents/{document}/reject', [ClientManagementController::class, 'reject'])
        ->name('client-management.documents.reject');

    Route::put('/client-management/users/{user}/toggle-verified', [ClientManagementController::class, 'toggleVerified'])
        ->name('client-management.users.toggle-verified');

    // Corporate Clients (NEW)
    Route::put('/client-management/corporate/{client}/approve', [ClientManagementController::class, 'approveCorporate'])
        ->name('client-management.corporate.approve');

    Route::put('/client-management/corporate/{client}/reject', [ClientManagementController::class, 'rejectCorporate'])
        ->name('client-management.corporate.reject');


        Route::get('/client-management/corporate/{client}/document/{type}', [ClientManagementController::class, 'previewCorporateDoc'])
    ->name('client-management.corporate.document');
});

/* ══════════════════════════════════════════════════════════════════
   VACANCY (public — anyone can browse + apply)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/vacancy', [\App\Http\Controllers\VacancyController::class, 'index'])
    ->name('vacancy.index');

Route::get('/vacancy/{vacancy:slug}', [\App\Http\Controllers\VacancyController::class, 'show'])
    ->name('vacancy.show');

Route::get('/vacancy/{vacancy:slug}/apply', [\App\Http\Controllers\VacancyController::class, 'showApply'])
    ->name('vacancy.apply');

Route::post('/vacancy/{vacancy:slug}/apply', [\App\Http\Controllers\VacancyController::class, 'storeApplication'])
    ->middleware('throttle:5,1') // 5 apps per minute per IP
    ->name('vacancy.apply.store');

Route::get('/vacancy/{vacancy:slug}/apply/success', [\App\Http\Controllers\VacancyController::class, 'applySuccess'])
    ->name('vacancy.apply.success');

/* ══════════════════════════════════════════════════════════════════
   VACANCY APPLICATIONS (admin)
   ══════════════════════════════════════════════════════════════════ */
Route::middleware(['auth', 'permission:manage vacancies'])
    ->prefix('vacancy-applications')->name('vacancy-applications.')
    ->group(function () {
        Route::get('/',                      [\App\Http\Controllers\VacancyApplicationController::class, 'index'])->name('index');

        Route::get('/export', [\App\Http\Controllers\VacancyApplicationController::class, 'exportCsv'])->name('export');
        Route::get('/{application}',         [\App\Http\Controllers\VacancyApplicationController::class, 'show'])->name('show');
        Route::put('/{application}/status',  [\App\Http\Controllers\VacancyApplicationController::class, 'updateStatus'])->name('status');
Route::get('/{application}/cv', [\App\Http\Controllers\VacancyApplicationController::class, 'viewCv'])->name('cv');
        Route::delete('/{application}',      [\App\Http\Controllers\VacancyApplicationController::class, 'destroy'])->name('destroy');
    });




/* ══════════════════════════════════════════════════════════════════
   LEGAL (public)
   ══════════════════════════════════════════════════════════════════ */
Route::get('/legal/terms',      fn () => Inertia::render('legal/terms'))->name('legal.terms');
Route::get('/legal/privacy',    fn () => Inertia::render('legal/privacy'))->name('legal.privacy');
Route::get('/legal/cookies',    fn () => Inertia::render('legal/cookies'))->name('legal.cookies');
Route::get('/legal/disclaimer', fn () => Inertia::render('legal/disclaimer'))->name('legal.disclaimer');

/* ══════════════════════════════════════════════════════════════════
   SETTINGS
   ══════════════════════════════════════════════════════════════════ */
require __DIR__.'/settings.php';