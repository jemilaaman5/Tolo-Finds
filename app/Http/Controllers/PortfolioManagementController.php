<?php

namespace App\Http\Controllers;

use App\Models\Portfolio;
use App\Services\Provider\PortfolioService;
use App\Services\Support\ToloSchemaRepair;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PortfolioManagementController extends Controller
{
    public function __construct(protected PortfolioService $portfolios) {}

    public const TABS = [
        'pending'  => 'Pending',
        'active'   => 'Active',
        'rejected' => 'Rejected',
        'all'      => 'All',
    ];

    public function index(Request $request, ToloSchemaRepair $schemaRepair)
    {
        $schemaRepair->ensurePortfolios();

        $tab    = $request->query('status', 'pending');
        $search = trim((string) $request->query('q'));

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'pending';
        }

        /* ─── Items for current tab ─── */
        $query = $tab === 'all'
            ? $this->portfolios->allForAdmin()
            : $this->portfolios->allForAdmin($tab);

        // Optional search (works if the collection is iterable)
        if ($search !== '' && $query instanceof \Illuminate\Support\Collection) {
            $needle = mb_strtolower($search);
            $query = $query->filter(function ($p) use ($needle) {
                return str_contains(mb_strtolower((string) ($p->title ?? '')), $needle)
                    || str_contains(mb_strtolower((string) ($p->description ?? '')), $needle)
                    || str_contains(mb_strtolower((string) ($p->user?->full_name ?? '')), $needle);
            })->values();
        }

        $items = collect($query)->map(fn (Portfolio $p) => $this->serialize($p))->values();

        /* ─── Counts for tabs ─── */
        $counts = [
            'pending'  => $this->safeCount('pending'),
            'active'   => $this->safeCount('active'),
            'rejected' => $this->safeCount('rejected'),
            'all'      => $this->safeCount(null),
        ];

        return Inertia::render('PortfolioManagement/Index', [
            'tab'   => $tab,
            'tabs'  => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $counts[$key] ?? 0,
            ])->values(),

            'stats' => [
                'pending'        => $counts['pending'],
                'active'         => $counts['active'],
                'rejected'       => $counts['rejected'],
                'verified_count' => $this->verifiedCount(),
            ],

            'items'   => $items,
            'filters' => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  ACTIONS
     * ════════════════════════════════════════════════ */

    public function approve(Request $request, Portfolio $portfolio)
    {
        $data = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $this->portfolios->approve(
            $portfolio,
            $data['notes'] ?? null,
            auth('admin')->id(),
        );

        return back()->with('success', 'Portfolio item approved and published.');
    }

    public function reject(Request $request, Portfolio $portfolio)
    {
        $data = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $this->portfolios->reject(
            $portfolio,
            $data['notes'] ?: 'Does not meet TOLO portfolio policy.',
            auth('admin')->id(),
        );

        return back()->with('success', 'Portfolio item rejected.');
    }

    public function verify(Request $request, Portfolio $portfolio)
    {
        $newState = ! $portfolio->is_verified_work;

        $this->portfolios->markVerifiedWork($portfolio, $newState, auth('admin')->id());

        return back()->with(
            'success',
            $newState ? 'Marked as verified work.' : 'Verified badge removed.',
        );
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function serialize(Portfolio $p): array
    {
        return [
            'id'          => $p->id,
            'title'       => $p->title,
            'description' => $p->description,
            'image_url'   => $p->image_url ?? $p->cover_image_url ?? null,
            'status'      => $p->status,
            'is_verified_work' => (bool) ($p->is_verified_work ?? false),

            'created_at'  => $p->created_at?->toIso8601String(),
            'updated_at'  => $p->updated_at?->toIso8601String(),

            'provider_name'  => $p->user?->full_name,
            'provider_phone' => $p->user?->phone,
            'provider_email' => $p->user?->email,

            'admin_notes'    => $p->admin_notes ?? null,
            'approved_at'    => $p->approved_at?->toIso8601String() ?? null,

            // Optional fields — will be null if columns don't exist
            'category'    => $p->category ?? null,
            'tags'        => is_array($p->tags ?? null) ? $p->tags : null,
            'likes_count' => isset($p->likes_count) ? (int) $p->likes_count : null,
        ];
    }

    protected function safeCount(?string $status): int
    {
        try {
            $list = $status === null
                ? $this->portfolios->allForAdmin()
                : $this->portfolios->allForAdmin($status);
            return collect($list)->count();
        } catch (\Throwable) {
            return 0;
        }
    }

    protected function verifiedCount(): int
    {
        try {
            return collect($this->portfolios->allForAdmin())
                ->filter(fn ($p) => (bool) ($p->is_verified_work ?? false))
                ->count();
        } catch (\Throwable) {
            return 0;
        }
    }
}