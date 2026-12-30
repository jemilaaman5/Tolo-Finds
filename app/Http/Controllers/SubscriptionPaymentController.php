<?php

namespace App\Http\Controllers;

use App\Models\SubscriptionPayment;
use App\Services\Provider\ProviderSubscriptionService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionPaymentController extends Controller
{
    public function __construct(protected ProviderSubscriptionService $subscriptions) {}

    /* ════════════════════════════════════════════════
     |  INDEX — pending + recent payments
     * ════════════════════════════════════════════════ */

    public function index(Request $request): Response
    {
        $tab    = $request->query('tab', 'pending');   // pending | recent
        $search = trim((string) $request->query('q'));

        /* ─── Pending ─── */
        $pendingQuery = SubscriptionPayment::query()
            ->with(['user:id,full_name,phone,email', 'subscription'])
            ->where('status', 'pending')
            ->orderByDesc('created_at');

        if ($search !== '') {
            $pendingQuery->whereHas('user', function ($u) use ($search) {
                $u->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $pending = $pendingQuery->get()->map(fn (SubscriptionPayment $p) => $this->serialize($p));

        /* ─── Recent (completed + failed) ─── */
        $recentQuery = SubscriptionPayment::query()
            ->with(['user:id,full_name,phone'])
            ->whereIn('status', ['completed', 'failed'])
            ->orderByDesc('updated_at')
            ->limit(30);

        if ($search !== '') {
            $recentQuery->whereHas('user', function ($u) use ($search) {
                $u->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $recent = $recentQuery->get()->map(fn (SubscriptionPayment $p) => $this->serialize($p));

        /* ─── KPI ─── */
        $kpi = [
            'pending_count'  => SubscriptionPayment::where('status', 'pending')->count(),
            'completed_30d'  => SubscriptionPayment::where('status', 'completed')
                ->where('updated_at', '>=', now()->subDays(30))
                ->count(),
            'failed_30d'     => SubscriptionPayment::where('status', 'failed')
                ->where('updated_at', '>=', now()->subDays(30))
                ->count(),
            'pending_amount' => (float) SubscriptionPayment::where('status', 'pending')->sum('amount_etb'),
        ];

        return Inertia::render('SubscriptionPayments/Index', [
            'tab'     => $tab,
            'pending' => $pending,
            'recent'  => $recent,
            'kpi'     => $kpi,
            'filters' => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  APPROVE
     * ════════════════════════════════════════════════ */

    public function approve(SubscriptionPayment $payment)
    {
        if ($payment->status !== 'pending') {
            return back()->with('error', 'This payment is no longer pending.');
        }

        $this->subscriptions->approvePendingPayment($payment);

        return back()->with('success', 'Subscription payment approved and plan activated.');
    }

    /* ════════════════════════════════════════════════
     |  REJECT
     * ════════════════════════════════════════════════ */

    public function reject(Request $request, SubscriptionPayment $payment)
    {
        if ($payment->status !== 'pending') {
            return back()->with('error', 'This payment is no longer pending.');
        }

        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $this->subscriptions->rejectPendingPayment($payment, $data['note'] ?? null);

        return back()->with('success', 'Payment rejected.');
    }

    /* ════════════════════════════════════════════════
     |  SERIALIZER
     * ════════════════════════════════════════════════ */

    protected function serialize(SubscriptionPayment $p): array
    {
        return [
            'id'         => $p->id,
            'status'     => $p->status,
            'amount_etb' => (float) $p->amount_etb,
            'method'     => $p->method ?? $p->payment_method ?? null,
            'reference'  => $p->reference ?? $p->transaction_reference ?? null,
            'note'       => $p->note ?? $p->admin_notes ?? null,
            'created_at' => $p->created_at?->toIso8601String(),
            'updated_at' => $p->updated_at?->toIso8601String(),

            'user_id'    => $p->user?->id,
            'user_name'  => $p->user?->full_name,
            'user_email' => $p->user?->email,
            'user_phone' => $p->user?->phone,

            'subscription' => $p->subscription ? [
                'id'    => $p->subscription->id,
                'name'  => $p->subscription->name ?? $p->subscription->plan_name ?? null,
                'tier'  => $p->subscription->tier ?? $p->subscription->plan_tier ?? null,
                'price' => (float) ($p->subscription->price ?? 0),
            ] : null,
        ];
    }
}