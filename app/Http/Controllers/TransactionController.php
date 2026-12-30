<?php

namespace App\Http\Controllers;

use App\Models\LoyaltyTransaction;
use App\Models\WalletTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TransactionController extends Controller
{
    public const TABS = [
        'wallet'  => 'Wallet Transactions',
        'loyalty' => 'Loyalty Points',
    ];

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $tab   = $request->query('tab', 'wallet');
        $search = trim((string) $request->query('q'));
        $type   = $request->query('type');
        $role   = $request->query('role');
        $dir    = $request->query('dir'); // credit | debit
        $from   = $request->query('from');
        $to     = $request->query('to');
        $sort   = $request->query('sort', 'created_at');
        $order  = $request->query('order', 'desc');
        $perPage = (int) $request->query('per_page', 25);

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'wallet';
        }
        $perPage = in_array($perPage, [10, 25, 50, 100], true) ? $perPage : 25;

        /* ─── Wallet transactions ─── */
        if ($tab === 'wallet') {
            $query = WalletTransaction::query()
                ->with(['user:id,full_name,phone,email,role']);

            $this->applySearch($query, $search);
            $this->applyFilters($query, $type, $role, $dir, $from, $to);
            $this->applySort($query, $sort, $order, [
                'created_at'  => 'created_at',
                'amount_etb'  => 'amount_etb',
                'id'          => 'id',
                'type'        => 'type',
            ]);

            $rows = $query->paginate($perPage)->withQueryString()
                ->through(fn (WalletTransaction $t) => $this->serializeWallet($t));

            $stats = $this->walletStats($type, $role, $dir, $from, $to, $search);
            $types = WalletTransaction::query()->select('type')->distinct()->orderBy('type')->pluck('type');
            $roles = WalletTransaction::query()->select('role')->distinct()->whereNotNull('role')->orderBy('role')->pluck('role');
        } else {
            $query = LoyaltyTransaction::query()
                ->with(['user:id,full_name,phone,email,role']);

            $this->applyLoyaltySearch($query, $search);
            $this->applyLoyaltyFilters($query, $type, $role, $dir, $from, $to);
            $this->applySort($query, $sort, $order, [
                'created_at' => 'created_at',
                'points'     => 'points',
                'id'         => 'id',
                'action_type'=> 'action_type',
            ]);

            $rows = $query->paginate($perPage)->withQueryString()
                ->through(fn (LoyaltyTransaction $t) => $this->serializeLoyalty($t));

            $stats = $this->loyaltyStats($type, $role, $dir, $from, $to, $search);
            $types = LoyaltyTransaction::query()->select('action_type')->distinct()->orderBy('action_type')->pluck('action_type');
            $roles = LoyaltyTransaction::query()->select('role')->distinct()->whereNotNull('role')->orderBy('role')->pluck('role');
        }

        return Inertia::render('Transactions/Index', [
            'tab'  => $tab,
            'tabs' => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $key === 'wallet'
                    ? WalletTransaction::count()
                    : LoyaltyTransaction::count(),
            ])->values(),

            'stats'    => $stats,
            'rows'     => $rows,
            'types'    => $types,
            'roles'    => $roles,
            'filters'  => [
                'q'        => $search,
                'type'     => $type,
                'role'     => $role,
                'dir'      => $dir,
                'from'     => $from,
                'to'       => $to,
                'sort'     => $sort,
                'order'    => $order,
                'per_page' => $perPage,
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  EXPORT CSV
     * ════════════════════════════════════════════════ */

    public function export(Request $request): StreamedResponse
    {
        $tab   = $request->query('tab', 'wallet');
        $search = trim((string) $request->query('q'));
        $type   = $request->query('type');
        $role   = $request->query('role');
        $dir    = $request->query('dir');
        $from   = $request->query('from');
        $to     = $request->query('to');
        $sort   = $request->query('sort', 'created_at');
        $order  = $request->query('order', 'desc');

        $filename = "transactions-{$tab}-" . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($tab, $search, $type, $role, $dir, $from, $to, $sort, $order) {
            $out = fopen('php://output', 'w');

            if ($tab === 'wallet') {
                fputcsv($out, [
                    'ID', 'Date', 'User', 'Role', 'Type', 'Direction',
                    'Amount (ETB)', 'Reference', 'Note',
                ]);

                $q = WalletTransaction::query()->with(['user:id,full_name']);
                $this->applySearch($q, $search);
                $this->applyFilters($q, $type, $role, $dir, $from, $to);
                $this->applySort($q, $sort, $order, [
                    'created_at' => 'created_at',
                    'amount_etb' => 'amount_etb',
                    'id'         => 'id',
                    'type'       => 'type',
                ]);

                foreach ($q->cursor() as $t) {
                    $amount = (float) $t->amount_etb;
                    fputcsv($out, [
                        $t->id,
                        $t->created_at?->toDateTimeString(),
                        $t->user?->full_name ?? '—',
                        $t->role ?? '—',
                        $t->type,
                        $amount >= 0 ? 'Credit' : 'Debit',
                        number_format($amount, 2, '.', ''),
                        $t->reference,
                        $t->note,
                    ]);
                }
            } else {
                fputcsv($out, [
                    'ID', 'Date', 'User', 'Role', 'Action', 'Points',
                    'Reference ID', 'Description',
                ]);

                $q = LoyaltyTransaction::query()->with(['user:id,full_name']);
                $this->applyLoyaltySearch($q, $search);
                $this->applyLoyaltyFilters($q, $type, $role, $dir, $from, $to);
                $this->applySort($q, $sort, $order, [
                    'created_at' => 'created_at',
                    'points'     => 'points',
                    'id'         => 'id',
                    'action_type'=> 'action_type',
                ]);

                foreach ($q->cursor() as $t) {
                    fputcsv($out, [
                        $t->id,
                        $t->created_at?->toDateTimeString(),
                        $t->user?->full_name ?? '—',
                        $t->role ?? '—',
                        $t->action_type,
                        $t->points,
                        $t->reference_id,
                        $t->description,
                    ]);
                }
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    /* ════════════════════════════════════════════════
     |  FILTER / SORT / SEARCH HELPERS
     * ════════════════════════════════════════════════ */

    protected function applySearch($query, string $needle): void
    {
        if ($needle === '') return;
        $query->where(function ($q) use ($needle) {
            $q->where('reference', 'like', "%{$needle}%")
              ->orWhere('note', 'like', "%{$needle}%")
              ->orWhereHas('user', function ($u) use ($needle) {
                  $u->where('full_name', 'like', "%{$needle}%")
                    ->orWhere('email', 'like', "%{$needle}%")
                    ->orWhere('phone', 'like', "%{$needle}%");
              });
        });
    }

    protected function applyFilters($query, ?string $type, ?string $role, ?string $dir, ?string $from, ?string $to): void
    {
        if ($type) $query->where('type', $type);
        if ($role) $query->where('role', $role);
        if ($dir === 'credit') $query->where('amount_etb', '>', 0);
        if ($dir === 'debit')  $query->where('amount_etb', '<', 0);
        if ($from) $query->whereDate('created_at', '>=', $from);
        if ($to)   $query->whereDate('created_at', '<=', $to);
    }

    protected function applySort($query, string $sort, string $order, array $allowed): void
    {
        $column = $allowed[$sort] ?? 'created_at';
        $direction = strtolower($order) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($column, $direction);
    }

    protected function applyLoyaltySearch($query, string $needle): void
    {
        if ($needle === '') return;
        $query->where(function ($q) use ($needle) {
            $q->where('description', 'like', "%{$needle}%")
              ->orWhere('reference_id', 'like', "%{$needle}%")
              ->orWhereHas('user', function ($u) use ($needle) {
                  $u->where('full_name', 'like', "%{$needle}%")
                    ->orWhere('email', 'like', "%{$needle}%")
                    ->orWhere('phone', 'like', "%{$needle}%");
              });
        });
    }

    protected function applyLoyaltyFilters($query, ?string $type, ?string $role, ?string $dir, ?string $from, ?string $to): void
    {
        if ($type) $query->where('action_type', $type);
        if ($role) $query->where('role', $role);
        if ($dir === 'credit') $query->where('points', '>', 0);
        if ($dir === 'debit')  $query->where('points', '<', 0);
        if ($from) $query->whereDate('created_at', '>=', $from);
        if ($to)   $query->whereDate('created_at', '<=', $to);
    }

    /* ════════════════════════════════════════════════
     |  STATS
     * ════════════════════════════════════════════════ */

    protected function walletStats(?string $type, ?string $role, ?string $dir, ?string $from, ?string $to, string $search): array
    {
        $base = WalletTransaction::query();
        $this->applySearch($base, $search);
        $this->applyFilters($base, $type, $role, $dir, $from, $to);

        $credits = (clone $base)->where('amount_etb', '>', 0)->sum('amount_etb');
        $debits  = (clone $base)->where('amount_etb', '<', 0)->sum('amount_etb');

        return [
            'count'        => (clone $base)->count(),
            'credits_etb'  => round((float) $credits, 2),
            'debits_etb'   => round(abs((float) $debits), 2),
            'net_etb'      => round((float) $credits + (float) $debits, 2),
        ];
    }

    protected function loyaltyStats(?string $type, ?string $role, ?string $dir, ?string $from, ?string $to, string $search): array
    {
        $base = LoyaltyTransaction::query();
        $this->applyLoyaltySearch($base, $search);
        $this->applyLoyaltyFilters($base, $type, $role, $dir, $from, $to);

        $earned = (clone $base)->where('points', '>', 0)->sum('points');
        $spent  = (clone $base)->where('points', '<', 0)->sum('points');

        return [
            'count'        => (clone $base)->count(),
            'credits_etb'  => (int) $earned,          // reuse keys so frontend stays simple
            'debits_etb'   => abs((int) $spent),
            'net_etb'      => (int) $earned + (int) $spent,
        ];
    }

    /* ════════════════════════════════════════════════
     |  SERIALIZERS
     * ════════════════════════════════════════════════ */

    protected function serializeWallet(WalletTransaction $t): array
    {
        return [
            'id'         => $t->id,
            'kind'       => 'wallet',
            'created_at' => $t->created_at?->toIso8601String(),
            'type'       => $t->type,
            'role'       => $t->role,
            'amount'     => (float) $t->amount_etb,
            'direction'  => (float) $t->amount_etb >= 0 ? 'credit' : 'debit',
            'reference'  => $t->reference,
            'note'       => $t->note,

            'user_id'     => $t->user_id,
            'user_name'   => $t->user?->full_name,
            'user_email'  => $t->user?->email,
            'user_phone'  => $t->user?->phone,
        ];
    }

    protected function serializeLoyalty(LoyaltyTransaction $t): array
    {
        return [
            'id'         => $t->id,
            'kind'       => 'loyalty',
            'created_at' => $t->created_at?->toIso8601String(),
            'type'       => $t->action_type,
            'role'       => $t->role,
            'amount'     => (int) $t->points,
            'direction'  => (int) $t->points >= 0 ? 'credit' : 'debit',
            'reference'  => $t->reference_id,
            'note'       => $t->description,

            'user_id'     => $t->user_id,
            'user_name'   => $t->user?->full_name,
            'user_email'  => $t->user?->email,
            'user_phone'  => $t->user?->phone,
        ];
    }
}