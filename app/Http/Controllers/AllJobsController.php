<?php

namespace App\Http\Controllers;

use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Services\Admin\AdminAuditService;
use App\Services\Notifications\AppNotificationService;
use App\Services\Push\PushNotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;

class AllJobsController extends Controller
{
    public const TABS = [
        'active'    => 'Active Jobs',
        'completed' => 'Completed Jobs',
        'cancelled' => 'Cancelled Jobs',
        'disputed'  => 'Disputed Jobs',
    ];

    public function __construct(
        protected AdminAuditService $audit,
        protected PushNotificationService $push,
        protected AppNotificationService $notifications,
    ) {}

    /* ════════════════════════════════════════════════
     |  INDEX — list jobs with tabs, stats, filters
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $tab    = $request->query('tab', 'active');
        $search = trim((string) $request->query('q'));

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'active';
        }

        $query = ServiceOrder::queryActive()
            ->with(['user:id,full_name,phone', 'providerUser:id,full_name,phone']);

        $this->applyTab($query, $tab);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('id', 'like', "%{$search}%")
                  ->orWhere('service_name', 'like', "%{$search}%")
                  ->orWhere('provider_name', 'like', "%{$search}%");
            });
        }

        $jobs = $query
            ->orderByDesc('created_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (ServiceOrder $o) => $this->serializeJob($o));

        return Inertia::render('AllJobs/Index', [
            'tab'   => $tab,
            'tabs'  => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $this->countFor($key),
            ])->values(),
            'stats'   => $this->statsFor($tab),
            'jobs'    => $jobs,
            'filters' => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  SHOW — single job detail
     * ════════════════════════════════════════════════ */

    public function show(string $job)
    {
        $order = ServiceOrder::queryActive()
            ->with(['user', 'providerUser'])
            ->findOrFail($job);

        if (Schema::hasTable('order_status_logs')) {
            $order->load('statusLogs');
        }

        $providers = User::query()
            ->where('role', 'provider')
            ->when(Schema::hasColumn('users', 'is_active'), fn ($q) => $q->where('is_active', true))
            ->orderBy('full_name')
            ->limit(200)
            ->get(['id', 'full_name', 'phone'])
            ->map(fn ($u) => [
                'id'    => $u->id,
                'name'  => $u->full_name,
                'phone' => $u->phone,
            ]);

        $commissionRate = app(\App\Services\Provider\ProviderWalletService::class)->platformCommissionRate();
        $commission     = round(((float) $order->price_etb) * $commissionRate, 2);
        $commissionPct  = round($commissionRate * 100, 1);

        return Inertia::render('AllJobs/Show', [
            'job' => [
                ...$this->serializeJob($order),
                'address'        => $order->address ?? null,
                'notes'          => $order->notes ?? null,
                'commission'     => $commission,
                'commission_pct' => $commissionPct,
                'status_logs'    => Schema::hasTable('order_status_logs') && $order->relationLoaded('statusLogs')
                    ? $order->statusLogs->map(fn ($l) => [
                        'id'         => $l->id,
                        'status'     => $l->status,
                        'note'       => $l->note,
                        'created_at' => $l->created_at?->toIso8601String(),
                    ])->values()
                    : [],
            ],
            'providers' => $providers,
        ]);
    }

    /* ════════════════════════════════════════════════
     |  UPDATE STATUS
     * ════════════════════════════════════════════════ */

    public function updateStatus(Request $request, string $job)
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'max:32'],
        ]);

        $order = ServiceOrder::queryActive()->findOrFail($job);
        $order->update(['status' => $data['status']]);

        if (Schema::hasTable('order_status_logs')) {
            \App\Models\OrderStatusLog::query()->create([
                'order_id'   => $order->id,
                'status'     => $data['status'],
                'note'       => 'Updated by admin',
                'created_at' => now(),
            ]);
        }

        $this->audit->log(
            auth('admin')->user(),
            'update_status',
            'bookings',
            'ServiceOrder',
            $order->id,
            'success',
            $data,
            $request,
        );

        return back()->with('success', 'Booking status updated.');
    }

    /* ════════════════════════════════════════════════
     |  REASSIGN PROVIDER
     * ════════════════════════════════════════════════ */

    public function reassign(Request $request, string $job)
    {
        $data = $request->validate([
            'provider_user_id' => ['required', 'integer'],
        ]);

        $order    = ServiceOrder::queryActive()->findOrFail($job);
        $provider = User::query()->where('role', 'provider')->findOrFail($data['provider_user_id']);
        $profile  = ProviderProfile::query()->where('user_id', $provider->id)->first();

        $order->update([
            'status'           => 'pending',
            'provider_user_id' => $provider->id,
            'provider_id'      => $profile?->slug,
            'provider_name'    => $provider->displayName(),
            'provider_phone'   => $provider->phone ?? '',
        ]);

        try {
            app(\App\Services\Order\BookingAlertService::class)->alertAssignedProviders($order->fresh());
        } catch (\Throwable $e) {
            \Log::warning('Booking alert failed', [
                'order' => $order->id,
                'error' => $e->getMessage(),
            ]);
        }

        $this->audit->log(
            auth('admin')->user(),
            'reassign',
            'bookings',
            'ServiceOrder',
            $order->id,
            'success',
            $data,
            $request,
        );

        return back()->with('success', 'Provider reassigned and alerted.');
    }

    /* ════════════════════════════════════════════════
     |  CANCEL
     * ════════════════════════════════════════════════ */

    public function cancel(Request $request, string $job)
    {
        $order = ServiceOrder::queryActive()->findOrFail($job);
        $order->update(['status' => 'cancelled']);

        if (Schema::hasTable('order_status_logs')) {
            \App\Models\OrderStatusLog::query()->create([
                'order_id'   => $order->id,
                'status'     => 'cancelled',
                'note'       => 'Cancelled by admin',
                'created_at' => now(),
            ]);
        }

        try {
            $this->push->notifyCustomerOrderUpdate(
                $order->fresh(),
                'Booking cancelled',
                "Your {$order->service_name} booking was cancelled by TOLO support.",
            );
        } catch (\Throwable $e) {
            \Log::warning('Cancel push failed', [
                'order' => $order->id,
                'error' => $e->getMessage(),
            ]);
        }

        $this->audit->log(
            auth('admin')->user(),
            'cancel',
            'bookings',
            'ServiceOrder',
            $order->id,
            'success',
            [],
            $request,
        );

        return back()->with('success', 'Booking cancelled.');
    }

    /* ════════════════════════════════════════════════
     |  INTERNAL HELPERS
     * ════════════════════════════════════════════════ */

    protected function applyTab($query, string $tab): void
    {
        match ($tab) {
            'active'    => $query->whereNotIn('status', ['completed', 'cancelled', 'no_response', 'refunded']),
            'completed' => $query->where('status', 'completed'),
            'cancelled' => $query->whereIn('status', ['cancelled', 'no_response']),
            'disputed'  => $query->where(function ($q) {
                if (Schema::hasColumn('service_orders', 'is_disputed')) {
                    $q->where('is_disputed', true);
                } elseif (Schema::hasColumn('service_orders', 'disputed_at')) {
                    $q->whereNotNull('disputed_at');
                } else {
                    $q->whereRaw('1 = 0');
                }
            }),
            default => null,
        };
    }

    protected function countFor(string $tab): int
    {
        $q = ServiceOrder::queryActive();
        $this->applyTab($q, $tab);
        return $q->count();
    }

    protected function statsFor(string $tab): array
    {
        $q = ServiceOrder::queryActive();
        $this->applyTab($q, $tab);

        return [
            'total'       => (clone $q)->count(),
            'paid'        => (clone $q)->where('top_up_paid', true)->count(),
            'unpaid'      => (clone $q)->where('top_up_paid', false)->count(),
            'total_value' => round((float) (clone $q)->sum('price_etb'), 2),
        ];
    }

    protected function serializeJob(ServiceOrder $o): array
    {
        return [
            'id'             => $o->id,
            'service_name'   => $o->service_name,
            'status'         => $o->status,
            'price_etb'      => (float) $o->price_etb,
            'top_up_paid'    => (bool) $o->top_up_paid,
            'created_at'     => $o->created_at?->toIso8601String(),
            'updated_at'     => $o->updated_at?->toIso8601String(),
            'customer_name'  => $o->user?->full_name,
            'customer_phone' => $o->user?->phone,
            'provider_name'  => $o->providerUser?->full_name,
            'provider_phone' => $o->providerUser?->phone,
        ];
    }
}