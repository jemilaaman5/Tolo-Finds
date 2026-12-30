<?php

namespace App\Http\Controllers;

use App\Models\ProviderWallet;
use App\Models\WalletTopUpRequest;
use App\Services\Admin\AdminWalletService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class WalletTopupController extends Controller
{
    public function __construct(protected AdminWalletService $wallets) {}

    /* ════════════════════════════════════════════════
     |  INDEX — balances + pending top-ups + recent
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $search = trim((string) $request->query('q'));
        $tab    = $request->query('tab', 'pending'); // pending | recent | balances

        if (! in_array($tab, ['pending', 'recent', 'balances'], true)) {
            $tab = 'pending';
        }

        /* ─── Balances (all provider wallets) ─── */
        $balancesQuery = ProviderWallet::query()
            ->with(['user:id,full_name,phone,email'])
            ->orderByDesc('balance_etb');

        if ($search !== '') {
            $needle = mb_strtolower($search);
            $balancesQuery->whereHas('user', function ($u) use ($needle) {
                $u->whereRaw('LOWER(full_name) LIKE ?', ["%{$needle}%"])
                  ->orWhereRaw('LOWER(phone) LIKE ?', ["%{$needle}%"])
                  ->orWhereRaw('LOWER(email) LIKE ?', ["%{$needle}%"]);
            });
        }

        $balances = $balancesQuery->get()->map(fn ($w) => [
            'id'                     => $w->id,
            'user_id'                => $w->user_id,
            'balance_etb'            => (float) $w->balance_etb,
            'pending_withdrawal_etb' => (float) $w->pending_withdrawal_etb,
            'updated_at'             => $w->updated_at?->toIso8601String(),

            'provider_name'  => $w->user?->full_name,
            'provider_phone' => $w->user?->phone,
            'provider_email' => $w->user?->email,
        ]);

        /* ─── Pending top-ups ─── */
        $pending = $this->wallets->pendingTopUps()->map(
            fn (WalletTopUpRequest $r) => $this->serializeTopUp($r)
        );

        /* ─── Recent (approved + rejected) ─── */
        $recent = $this->wallets->recentTopUps(30)->map(
            fn (WalletTopUpRequest $r) => [
                ...$this->serializeTopUp($r),
                'admin_notes' => $r->admin_notes,
                'approved_at' => $r->approved_at?->toIso8601String(),
                'reviewer'    => $r->reviewer?->full_name ?? $r->reviewer?->name ?? null,
            ]
        );

        return Inertia::render('WalletTopup/Index', [
            'tab'   => $tab,
            'tabs'  => [
                ['key' => 'pending',  'label' => 'Pending Requests', 'count' => $pending->count()],
                ['key' => 'recent',   'label' => 'Recent Decisions', 'count' => $recent->count()],
                ['key' => 'balances', 'label' => 'All Wallets',      'count' => $balances->count()],
            ],
            'summary' => [
                'pending_count' => $pending->count(),
                'pending_total' => round((float) $pending->sum('amount_etb'), 2),
                'recent_count'  => $recent->count(),
                'wallets_count' => $balances->count(),
                'wallets_total' => round((float) $balances->sum('balance_etb'), 2),
                'wallets_pending_withdrawals' => round((float) $balances->sum('pending_withdrawal_etb'), 2),
            ],
            'pending'  => $pending->values(),
            'recent'   => $recent->values(),
            'balances' => $balances->values(),
            'filters'  => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  APPROVE
     * ════════════════════════════════════════════════ */

    public function approve(WalletTopUpRequest $topUp)
    {
        $admin = auth('admin')->user();

        $ok = $this->wallets->approveTopUp($topUp, $admin);

        if (! $ok) {
            return back()->with('error', 'This request is no longer pending.');
        }

        return back()->with(
            'success',
            'Top-up of ETB ' . number_format((float) $topUp->amount_etb, 2) . ' approved and credited.',
        );
    }

    /* ════════════════════════════════════════════════
     |  REJECT
     * ════════════════════════════════════════════════ */

    public function reject(Request $request, WalletTopUpRequest $topUp)
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $admin = auth('admin')->user();

        $ok = $this->wallets->rejectTopUp($topUp, $data['note'] ?? null, $admin);

        if (! $ok) {
            return back()->with('error', 'This request is no longer pending.');
        }

        return back()->with('success', 'Top-up request rejected.');
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function serializeTopUp(WalletTopUpRequest $r): array
    {
        return [
            'id'                    => $r->id,
            'user_id'               => $r->user_id,
            'amount_etb'            => (float) $r->amount_etb,
            'payment_method'        => $r->payment_method,
            'method_label'          => $r->methodLabel(),
            'transaction_reference' => $r->transaction_reference,
            'sender_phone'          => $r->sender_phone,
            'sender_name'           => $r->sender_name,
            'receipt_url'           => $r->receipt_full_url ?? null,
            'status'                => $r->status,
            'created_at'            => $r->created_at?->toIso8601String(),

            'provider_name'  => $r->user?->full_name,
            'provider_phone' => $r->user?->phone,
            'provider_email' => $r->user?->email,
        ];
    }
}