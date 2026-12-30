<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Admin\AdminWalletService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProviderPayoutController extends Controller
{
    public function __construct(protected AdminWalletService $wallets) {}

    public function index(Request $request)
    {
        $search = trim((string) $request->query('q'));

        $wallets = $this->wallets->pendingWithdrawals();

        // Optional search across provider name / phone / email
        if ($search !== '') {
            $needle = mb_strtolower($search);
            $wallets = $wallets->filter(function ($w) use ($needle) {
                $u = $w->user;
                if (! $u) return false;
                return str_contains(mb_strtolower((string) $u->full_name), $needle)
                    || str_contains(mb_strtolower((string) $u->phone), $needle)
                    || str_contains(mb_strtolower((string) $u->email), $needle);
            })->values();
        }

        return Inertia::render('ProviderPayout/Index', [
            'wallets' => $wallets->map(fn ($w) => [
                'id'                      => $w->id,
                'user_id'                 => $w->user_id,
                'balance_etb'             => (float) $w->balance_etb,
                'pending_withdrawal_etb'  => (float) $w->pending_withdrawal_etb,
                'updated_at'              => $w->updated_at?->toIso8601String(),

                'provider_name'           => $w->user?->full_name,
                'provider_phone'          => $w->user?->phone,
                'provider_email'          => $w->user?->email,
                'provider_slug'           => $w->user?->providerProfile?->slug,
                'provider_username'       => $w->user?->providerProfile?->username,
            ])->values(),

            'summary' => [
                'count'       => $wallets->count(),
                'total_etb'   => round((float) $wallets->sum('pending_withdrawal_etb'), 2),
                'average_etb' => $wallets->count() > 0
                    ? round((float) $wallets->sum('pending_withdrawal_etb') / $wallets->count(), 2)
                    : 0.0,
            ],

            'filters' => ['q' => $search],
        ]);
    }

    public function markPaid(User $user)
    {
        $this->wallets->markWithdrawalPaid($user);

        return back()->with('success', 'Withdrawal marked as paid.');
    }
}