<?php

namespace App\Http\Controllers;

use App\Models\Advertisement;
use App\Models\Blog;
use App\Models\ContactSubmission;
use App\Models\CorporateClient;
use App\Models\CorporateServiceRequest;
use App\Models\Provider;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $role = $this->resolveRole($user);

        $data = match ($role) {
            'provider'  => $this->providerDashboard($user),
            'client'    => $this->clientDashboard($user),
            'support'   => $this->supportDashboard($user),
            'hr'        => $this->hrDashboard($user),
            'marketing' => $this->marketingDashboard($user),
            default     => $this->defaultDashboard($user),
        };

        return Inertia::render('dashboard', [
            'role' => $role,
            ...$data,
        ]);
    }

    /* ══════════════════════════════════════════════════════════════
       ROLE RESOLUTION
       ══════════════════════════════════════════════════════════════ */

    private function resolveRole(User $user): string
    {
        if ($user->hasRole('Provider'))  return 'provider';
        if ($user->hasRole('Client'))    return 'client';
        if ($user->hasRole('Support'))   return 'support';
        if ($user->hasRole('HR'))        return 'hr';
        if ($user->hasRole('Marketing')) return 'marketing';

        return 'user';
    }

    /* ══════════════════════════════════════════════════════════════
       PROVIDER — their own profile, availability, and activity
       ══════════════════════════════════════════════════════════════ */

    private function providerDashboard(User $user): array
    {
        $provider = $user->provider()->with('service.category')->first();

        if (! $provider) {
            return [
                'onboardingRequired' => true,
                'stats'              => [],
                'recentActivity'     => [],
                'quickLinks'         => [],
            ];
        }

        // Helper flags
        $isApproved   = $provider->status === 'approved';
        $hasService   = (bool) $provider->service;
        $hasPayment   = $provider->paymentMethods()->where('is_primary', true)->exists();
        $isComplete   = $isApproved && $hasService && $hasPayment;

        $stats = [
            [
                'label' => 'Profile Status',
                'value' => $this->humanizeStatus($provider->status),
                'hint'  => $isApproved
                    ? 'Visible to customers'
                    : ($provider->status === 'rejected'
                        ? 'See rejection reason'
                        : 'Awaiting review'),
                'tone'  => match ($provider->status) {
                    'approved'     => 'success',
                    'rejected'     => 'danger',
                    'under_review' => 'info',
                    default        => 'warning',
                },
            ],
            [
                'label' => 'Service Offered',
                'value' => $provider->service?->title ?? 'Not set',
                'hint'  => $provider->service?->category?->name ?? 'Choose a service',
                'tone'  => $hasService ? 'default' : 'danger',
            ],
            [
                'label' => 'Base Rate',
                'value' => $this->formatPrice($provider),
                'hint'  => $hasPayment
                    ? 'Payouts configured'
                    : 'Add a payout method',
                'tone'  => $hasPayment ? 'default' : 'warning',
            ],
            [
                'label' => 'Service Radius',
                'value' => ($provider->service_radius_km ?? 0) . ' km',
                'hint'  => $this->providerAreaLabel($provider),
                'tone'  => 'default',
            ],
        ];

        // Recent notifications for the provider (if they have any)
        $recentNotifications = \App\Models\Notification::query()
            ->visibleTo($user)
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($n) => [
                'id'     => $n->id,
                'title'  => $n->title,
                'name'   => $n->message,
                'status' => $n->type,
                'date'   => $n->created_at?->diffForHumans(),
            ]);

        return [
            'onboardingRequired' => ! $isComplete,
            'stats'              => $stats,
            'recentActivity'     => $recentNotifications->all(),
            'quickLinks'         => [
                ['label' => 'Edit Profile',        'href' => '/new-applications'],
                ['label' => 'My Public Page',      'href' => $hasService
                    ? '/services/' . $provider->service->category?->slug . '/' . $provider->service->slug
                    : '/services'],
                ['label' => 'Notifications',       'href' => '/notifications'],
            ],
        ];
    }

    private function humanizeStatus(?string $status): string
    {
        return ucfirst(str_replace('_', ' ', $status ?? 'unknown'));
    }

    private function providerAreaLabel(Provider $provider): string
    {
        $parts = array_filter([
            $provider->sub_city,
            $provider->city,
        ]);
        return ! empty($parts) ? implode(', ', $parts) : 'Set your service area';
    }

    private function formatPrice(Provider $provider): string
    {
        return match ($provider->pricing_model) {
            'hourly'  => number_format($provider->hourly_rate ?? 0) . ' ETB/hr',
            'per-job' => 'From ' . number_format($provider->minimum_job_price ?? 0) . ' ETB',
            'quote'   => 'Quote on request',
            default   => 'Not set',
        };
    }

    /* ══════════════════════════════════════════════════════════════
       CLIENT — their company, requests, and spend
       ══════════════════════════════════════════════════════════════ */

    private function clientDashboard(User $user): array
    {
        $client = CorporateClient::where('user_id', $user->id)->first();

        if (! $client) {
            return [
                'onboardingRequired' => true,
                'stats'              => [],
                'recentActivity'     => [],
                'quickLinks'         => [],
            ];
        }

        $requestCounts = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $openRequests = ($requestCounts['submitted'] ?? 0)
            + ($requestCounts['in_review'] ?? 0)
            + ($requestCounts['approved'] ?? 0);

        $totalSpend = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->where('status', 'completed')
            ->sum('estimated_cost');

        $recentRequests = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($r) => [
                'id'     => $r->request_id,
                'code'   => $r->request_code,
                'title'  => $r->service_title_snapshot,
                'name'   => $r->service_category,
                'status' => $r->status,
                'date'   => $r->submitted_at?->diffForHumans(),
            ]);

        $stats = [
            [
                'label' => 'Open Requests',
                'value' => (string) $openRequests,
                'hint'  => 'Awaiting action',
                'tone'  => $openRequests > 0 ? 'info' : 'default',
            ],
            [
                'label' => 'Completed',
                'value' => (string) ($requestCounts['completed'] ?? 0),
                'hint'  => 'All-time',
                'tone'  => 'success',
            ],
            [
                'label' => 'Total Spend',
                'value' => $totalSpend > 0
                    ? number_format((float) $totalSpend) . ' ETB'
                    : '0 ETB',
                'hint'  => 'On completed jobs',
                'tone'  => 'default',
            ],
            [
                'label' => 'Account Status',
                'value' => $this->humanizeStatus($client->status),
                'hint'  => $client->status === 'approved'
                    ? 'Verified corporate'
                    : 'In progress',
                'tone'  => $client->status === 'approved' ? 'success' : 'warning',
            ],
        ];

        return [
            'onboardingRequired' => $client->status !== 'approved',
            'stats'              => $stats,
            'recentActivity'     => $recentRequests->all(),
            'quickLinks'         => [
                ['label' => 'New Service Request', 'href' => '/service-request/create'],
                ['label' => 'All Requests',        'href' => '/service-request'],
                ['label' => 'Company Profile',     'href' => '/client-onboarding'],
            ],
        ];
    }

    /* ══════════════════════════════════════════════════════════════
       SUPPORT — inbox pressure and response tracking
       ══════════════════════════════════════════════════════════════ */

    private function supportDashboard(User $user): array
    {
        $unreadMessages = ContactSubmission::where('is_read', false)->count();
        $newMessages    = ContactSubmission::where('status', 'new')->count();
        $totalMessages  = ContactSubmission::count();
        $repliedCount   = ContactSubmission::where('status', 'replied')->count();

        // Today's incoming
        $todayMessages = ContactSubmission::whereDate('created_at', today())->count();

        $stats = [
            [
                'label' => 'Unread',
                'value' => (string) $unreadMessages,
                'hint'  => 'Awaiting your reply',
                'tone'  => $unreadMessages > 0 ? 'warning' : 'success',
            ],
            [
                'label' => 'New Today',
                'value' => (string) $todayMessages,
                'hint'  => $todayMessages > 0 ? 'Fresh inquiries' : 'No new messages',
                'tone'  => $todayMessages > 0 ? 'info' : 'default',
            ],
            [
                'label' => 'Replied',
                'value' => (string) $repliedCount,
                'hint'  => 'Awaiting customer',
                'tone'  => 'success',
            ],
            [
                'label' => 'Total Messages',
                'value' => (string) $totalMessages,
                'hint'  => 'All time',
                'tone'  => 'default',
            ],
        ];

        $recentMessages = ContactSubmission::latest()
            ->take(5)
            ->get()
            ->map(fn ($c) => [
                'id'     => $c->id,
                'title'  => $c->subject ?: '(no subject)',
                'name'   => $c->name . ' · ' . $c->email,
                'status' => $c->status,
                'date'   => $c->created_at?->diffForHumans(),
            ]);

        return [
            'onboardingRequired' => false,
            'stats'              => $stats,
            'recentActivity'     => $recentMessages->all(),
            'quickLinks'         => [
                ['label' => 'Inbox',              'href' => '/contact-messages'],
                ['label' => 'Unread Only',        'href' => '/contact-messages?filter=unread'],
                ['label' => 'Notifications',      'href' => '/notifications'],
            ],
        ];
    }

    /* ══════════════════════════════════════════════════════════════
       HR — workforce pipeline and provider health
       ══════════════════════════════════════════════════════════════ */

    private function hrDashboard(User $user): array
    {
        $pending   = Provider::whereIn('status', ['pending', 'under_review'])->count();
        $approved  = Provider::where('status', 'approved')->count();
        $rejected  = Provider::where('status', 'rejected')->count();
        $suspended = Provider::where('status', 'suspended')->count();
        $total     = Provider::count();

        // Submissions in the last 7 days
        $newThisWeek = Provider::where('submitted_at', '>=', now()->subDays(7))->count();

        $stats = [
            [
                'label' => 'Pending Review',
                'value' => (string) $pending,
                'hint'  => $pending > 0 ? 'Awaiting your action' : 'Queue is clear',
                'tone'  => $pending > 0 ? 'warning' : 'success',
            ],
            [
                'label' => 'New This Week',
                'value' => (string) $newThisWeek,
                'hint'  => 'Applications received',
                'tone'  => $newThisWeek > 0 ? 'info' : 'default',
            ],
            [
                'label' => 'Active Providers',
                'value' => (string) $approved,
                'hint'  => 'Approved and running',
                'tone'  => 'success',
            ],
            [
                'label' => 'Rejected / Suspended',
                'value' => (string) ($rejected + $suspended),
                'hint'  => 'All time',
                'tone'  => ($rejected + $suspended) > 0 ? 'danger' : 'default',
            ],
        ];

        $recentApplications = Provider::with(['user:id,name', 'service:id,title'])
            ->whereIn('status', ['pending', 'under_review'])
            ->latest('submitted_at')
            ->take(5)
            ->get()
            ->map(fn ($p) => [
                'id'     => $p->id,
                'title'  => $p->user?->name ?? 'Unknown',
                'name'   => $p->service?->title ?? 'No service chosen',
                'status' => $p->status,
                'date'   => $p->submitted_at?->diffForHumans(),
            ]);

        return [
            'onboardingRequired' => false,
            'stats'              => $stats,
            'recentActivity'     => $recentApplications->all(),
            'quickLinks'         => [
                ['label' => 'Review Applications', 'href' => '/provider-management'],
                ['label' => 'Application History', 'href' => '/application-history'],
                ['label' => 'Notifications',       'href' => '/notifications'],
            ],
        ];
    }

    /* ══════════════════════════════════════════════════════════════
       MARKETING — content, ads, and platform footprint
       ══════════════════════════════════════════════════════════════ */

    private function marketingDashboard(User $user): array
    {
        $publishedBlogs = Blog::where('status', 'published')->count();
        $draftBlogs     = Blog::where('status', 'draft')->count();
        $activeAds      = Advertisement::where('is_active', true)->count();
        $activeServices = Service::where('status', true)->count();

        // Ad performance — impressions and clicks
        $adTotals = Advertisement::where('is_active', true)
            ->selectRaw('COALESCE(SUM(impressions),0) as impressions, COALESCE(SUM(clicks),0) as clicks')
            ->first();

        $totalImpressions = (int) ($adTotals->impressions ?? 0);
        $totalClicks      = (int) ($adTotals->clicks ?? 0);
        $ctr = $totalImpressions > 0
            ? round(($totalClicks / $totalImpressions) * 100, 2)
            : 0.0;

        $stats = [
            [
                'label' => 'Active Ads',
                'value' => (string) $activeAds,
                'hint'  => $activeAds > 0 ? 'Currently running' : 'No ads live',
                'tone'  => $activeAds > 0 ? 'success' : 'default',
            ],
            [
                'label' => 'Ad Impressions',
                'value' => number_format($totalImpressions),
                'hint'  => 'Across all active ads',
                'tone'  => 'info',
            ],
            [
                'label' => 'Ad Clicks',
                'value' => number_format($totalClicks),
                'hint'  => $ctr > 0 ? $ctr . '% CTR' : 'No clicks yet',
                'tone'  => 'default',
            ],
            [
                'label' => 'Published Posts',
                'value' => (string) $publishedBlogs,
                'hint'  => $draftBlogs > 0
                    ? $draftBlogs . ' draft' . ($draftBlogs > 1 ? 's' : '')
                    : 'All published',
                'tone'  => $publishedBlogs > 0 ? 'success' : 'default',
            ],
        ];

        $recentBlogs = Blog::latest()
            ->take(5)
            ->get()
            ->map(fn ($b) => [
                'id'     => $b->id,
                'title'  => $b->title,
                'name'   => $b->category?->name ?? 'Uncategorized',
                'status' => $b->status,
                'date'   => $b->published_at?->diffForHumans()
                    ?? $b->created_at?->diffForHumans(),
            ]);

        return [
            'onboardingRequired' => false,
            'stats'              => $stats,
            'recentActivity'     => $recentBlogs->all(),
            'quickLinks'         => [
                ['label' => 'Blog Management',    'href' => '/blog-management'],
                ['label' => 'Advertisement',      'href' => '/advertisement'],
                ['label' => 'Service Management', 'href' => '/service-management'],
                ['label' => 'Client Management',  'href' => '/client-management'],
            ],
        ];
    }

    /* ══════════════════════════════════════════════════════════════
       DEFAULT — no role assigned
       ══════════════════════════════════════════════════════════════ */

    private function defaultDashboard(User $user): array
    {
        return [
            'onboardingRequired' => false,
            'stats' => [
                [
                    'label' => 'Service Categories',
                    'value' => (string) ServiceCategory::where('status', true)->count(),
                    'hint'  => 'Available on the platform',
                    'tone'  => 'default',
                ],
                [
                    'label' => 'Services',
                    'value' => (string) Service::where('status', true)->count(),
                    'hint'  => 'Currently listed',
                    'tone'  => 'default',
                ],
                [
                    'label' => 'Verified Providers',
                    'value' => (string) Provider::where('status', 'approved')->count(),
                    'hint'  => 'Ready to book',
                    'tone'  => 'success',
                ],
                [
                    'label' => 'Blog Posts',
                    'value' => (string) Blog::where('status', 'published')->count(),
                    'hint'  => 'Published',
                    'tone'  => 'default',
                ],
            ],
            'quickLinks' => [
                ['label' => 'Browse Services',   'href' => '/services'],
                ['label' => 'Become a Provider', 'href' => '/providers/register'],
                ['label' => 'Read Blog',         'href' => '/blog'],
            ],
        ];
    }
}