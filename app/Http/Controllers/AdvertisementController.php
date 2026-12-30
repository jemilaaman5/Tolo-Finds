<?php

namespace App\Http\Controllers;

use App\Models\Advertisement;
use App\Models\AdvertisementReport;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AdvertisementController extends Controller
{
    /* ════════════════════════════════════════════════
     |  INDEX — review queue
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $search    = trim((string) $request->get('search', ''));
        $status    = $request->get('status', 'pending');
        $placement = $request->get('placement', 'all');
        $audience  = $request->get('audience', 'all');
        $sort      = $request->get('sort', 'latest');

        $query = Advertisement::query()
            ->with([
                'user:id,full_name,nickname,email,phone,avatar_path,avatar_emoji',
                'reviewer:id,full_name,nickname',
            ]);

        // Status filter
        if ($status === 'pending') {
            $query->where('status', 'pending');
        } elseif ($status === 'approved') {
            $query->whereIn('status', ['approved', 'active']);
        } elseif ($status === 'rejected') {
            $query->where('status', 'rejected');
        } elseif ($status === 'draft') {
            $query->where('status', 'draft');
        } elseif ($status === 'paused') {
            $query->where('status', 'paused');
        } elseif ($status === 'expired') {
            $query->where(function ($q) {
                $q->where('status', 'expired')
                  ->orWhere(fn ($w) => $w->whereNotNull('ends_at')->where('ends_at', '<', now()));
            });
        } elseif ($status === 'running') {
            $query->whereIn('status', ['approved', 'active'])
                  ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
                  ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', now()));
        }

        // Search
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('category', 'like', "%{$search}%")
                  ->orWhereHas('user', fn ($u) => $u
                      ->where('full_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%"));
            });
        }

        if ($placement !== 'all' && in_array($placement, Advertisement::PLACEMENTS, true)) {
            $query->where('placement', $placement);
        }

        if ($audience !== 'all' && in_array($audience, Advertisement::AUDIENCES, true)) {
            $query->where('visibility', $audience);
        }

        match ($sort) {
            'oldest'   => $query->oldest(),
            'title'    => $query->orderBy('title'),
            'views'    => $query->orderByDesc('view_count'),
            'priority' => $query->orderBy('placement')->orderBy('sort_order'),
            'ends_at'  => $query->orderBy('ends_at'),
            default    => $query->latest(),
        };

        $advertisements = $query->paginate(15)->withQueryString()->through(
            fn (Advertisement $a) => $a->toAdminArray()
        );

        return Inertia::render('Advertisement/Index', [
            'advertisements' => $advertisements,
            'filters' => [
                'search'    => $search,
                'status'    => $status,
                'placement' => $placement,
                'audience'  => $audience,
                'sort'      => $sort,
            ],
            'placements' => Advertisement::PLACEMENTS,
            'audiences'  => Advertisement::AUDIENCES,
            'boostTiers' => Advertisement::BOOST_TIERS,
            'statuses'   => Advertisement::STATUSES,
            'stats' => [
                'total'       => Advertisement::count(),
                'pending'     => Advertisement::where('status', 'pending')->count(),
                'approved'    => Advertisement::whereIn('status', ['approved', 'active'])->count(),
                'rejected'    => Advertisement::where('status', 'rejected')->count(),
                'drafts'      => Advertisement::where('status', 'draft')->count(),
                'paused'      => Advertisement::where('status', 'paused')->count(),
                'expired'     => Advertisement::where(function ($q) {
                    $q->where('status', 'expired')
                      ->orWhere(fn ($w) => $w->whereNotNull('ends_at')->where('ends_at', '<', now()));
                })->count(),
                'impressions' => (int) Advertisement::sum('view_count'),
                'reports'     => AdvertisementReport::count(),
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  SHOW — for preview modal
     * ════════════════════════════════════════════════ */

    public function show(Advertisement $advertisement)
    {
        $advertisement->load(['user', 'reviewer', 'reports.user']);

        return response()->json([
            'advertisement' => $advertisement->toAdminArray(),
            'reports' => $advertisement->reports->map(fn ($r) => [
                'id'         => $r->id,
                'reason'     => $r->reason,
                'details'    => $r->details,
                'user_name'  => $r->user?->display_name,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    /* ════════════════════════════════════════════════
     |  CREATE / STORE
     * ════════════════════════════════════════════════ */

    public function create()
    {
        return Inertia::render('Advertisement/Create', [
            'placements' => Advertisement::PLACEMENTS,
            'audiences'  => Advertisement::AUDIENCES,
            'boostTiers' => Advertisement::BOOST_TIERS,
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        if ($request->hasFile('image_file')) {
            $data['cover_path'] = $request->file('image_file')->store('advertisements', 'public');
        }

        if ($request->hasFile('gallery_files')) {
            $paths = [];
            foreach ($request->file('gallery_files') as $file) {
                $paths[] = $file->store('advertisements/gallery', 'public');
            }
            $data['gallery_paths'] = $paths;
        }

        $data['user_id']         = Auth::id();
        $data['advertiser_role'] = $data['advertiser_role'] ?? 'marketing';
        $data['status']          = ($data['is_active'] ?? '1') === '1' ? 'active' : 'draft';
        $data['visibility']      = $data['target_audience'] ?? 'everyone';
        $data['ad_type']         = $data['ad_type']         ?? 'banner';
        $data['category']        = $data['category']        ?? 'general';
        $data['boost_tier']      = $data['boost_tier']      ?? 'standard';
        $data['sort_order']      = $data['sort_order']      ?? 0;

        unset(
            $data['image_file'], $data['gallery_files'],
            $data['target_audience'], $data['is_active'],
            $data['link_url'], $data['cta_text'], $data['image'],
        );

        $ad = Advertisement::create($data);

        return redirect()
            ->route('advertisement.index')
            ->with('success', "Advertisement \"{$ad->title}\" created.");
    }

    /* ════════════════════════════════════════════════
     |  EDIT / UPDATE
     * ════════════════════════════════════════════════ */

    public function edit(Advertisement $advertisement)
    {
        $advertisement->load(['user:id,full_name,nickname,email,avatar_path,avatar_emoji']);

        return Inertia::render('Advertisement/Edit', [
            'advertisement' => $advertisement->toAdminArray(),
            'placements'    => Advertisement::PLACEMENTS,
            'audiences'     => Advertisement::AUDIENCES,
            'boostTiers'    => Advertisement::BOOST_TIERS,
        ]);
    }

    public function update(Request $request, Advertisement $advertisement)
    {
        $data = $this->validated($request);

        if ($request->hasFile('image_file')) {
            if ($advertisement->cover_path && ! str_starts_with($advertisement->cover_path, 'http')) {
                Storage::disk('public')->delete($advertisement->cover_path);
            }
            $data['cover_path'] = $request->file('image_file')->store('advertisements', 'public');
        }

        if ($request->hasFile('gallery_files')) {
            foreach ($advertisement->gallery_paths ?? [] as $old) {
                if (! str_starts_with($old, 'http')) {
                    Storage::disk('public')->delete($old);
                }
            }
            $paths = [];
            foreach ($request->file('gallery_files') as $file) {
                $paths[] = $file->store('advertisements/gallery', 'public');
            }
            $data['gallery_paths'] = $paths;
        }

        $data['status']     = ($data['is_active'] ?? '1') === '1' ? 'active' : 'draft';
        $data['visibility'] = $data['target_audience'] ?? 'everyone';
        $data['ad_type']    = $data['ad_type']         ?? 'banner';
        $data['category']   = $data['category']        ?? 'general';
        $data['boost_tier'] = $data['boost_tier']      ?? 'standard';
        $data['sort_order'] = $data['sort_order']      ?? 0;

        unset(
            $data['image_file'], $data['gallery_files'],
            $data['target_audience'], $data['is_active'],
            $data['link_url'], $data['cta_text'], $data['image'],
        );

        $advertisement->update($data);

        return redirect()
            ->route('advertisement.index')
            ->with('success', "Advertisement \"{$advertisement->title}\" updated.");
    }

    /* ════════════════════════════════════════════════
     |  DESTROY
     * ════════════════════════════════════════════════ */

    public function destroy(Advertisement $advertisement)
    {
        if ($advertisement->cover_path && ! str_starts_with($advertisement->cover_path, 'http')) {
            Storage::disk('public')->delete($advertisement->cover_path);
        }
        foreach ($advertisement->gallery_paths ?? [] as $p) {
            if (! str_starts_with($p, 'http')) {
                Storage::disk('public')->delete($p);
            }
        }

        $title = $advertisement->title;
        $advertisement->delete();

        return back()->with('success', "Advertisement \"{$title}\" deleted.");
    }

    /* ════════════════════════════════════════════════
     |  MODERATION ACTIONS
     * ════════════════════════════════════════════════ */

    public function approve(Request $request, Advertisement $advertisement)
    {
        $advertisement->approve(Auth::id());

        return back()->with('success', "Advertisement \"{$advertisement->title}\" approved.");
    }

    public function reject(Request $request, Advertisement $advertisement)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $advertisement->reject(Auth::id(), $data['reason']);

        return back()->with('success', "Advertisement \"{$advertisement->title}\" rejected.");
    }

    public function pause(Advertisement $advertisement)
    {
        $advertisement->pause();
        return back()->with('success', 'Advertisement paused.');
    }

    public function resume(Advertisement $advertisement)
    {
        $advertisement->resume(Auth::id());
        return back()->with('success', 'Advertisement resumed.');
    }

    public function feature(Advertisement $advertisement)
    {
        $advertisement->update(['boost_tier' => 'premium']);
        return back()->with('success', 'Advertisement boosted to premium.');
    }

    public function updateNotes(Request $request, Advertisement $advertisement)
    {
        $data = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:500'],
        ]);

        $advertisement->update(['admin_notes' => $data['admin_notes']]);

        return back()->with('success', 'Admin notes saved.');
    }

    /* ════════════════════════════════════════════════
     |  BULK ACTIONS
     * ════════════════════════════════════════════════ */

    public function bulkApprove(Request $request)
    {
        $ids = $request->validate([
            'ids'   => ['required', 'array'],
            'ids.*' => 'integer',
        ])['ids'];

        Advertisement::whereIn('id', $ids)->get()
            ->each(fn ($ad) => $ad->approve(Auth::id()));

        return back()->with('success', count($ids) . ' advertisement(s) approved.');
    }

    public function bulkReject(Request $request)
    {
        $data = $request->validate([
            'ids'    => ['required', 'array'],
            'ids.*'  => 'integer',
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        Advertisement::whereIn('id', $data['ids'])->get()
            ->each(fn ($ad) => $ad->reject(Auth::id(), $data['reason']));

        return back()->with('success', count($data['ids']) . ' advertisement(s) rejected.');
    }

    public function bulkDestroy(Request $request)
    {
        $ids = $request->validate([
            'ids'   => ['required', 'array'],
            'ids.*' => 'integer',
        ])['ids'];

        Advertisement::whereIn('id', $ids)->get()->each(function ($ad) {
            if ($ad->cover_path && ! str_starts_with($ad->cover_path, 'http')) {
                Storage::disk('public')->delete($ad->cover_path);
            }
            foreach ($ad->gallery_paths ?? [] as $p) {
                if (! str_starts_with($p, 'http')) {
                    Storage::disk('public')->delete($p);
                }
            }
            $ad->delete();
        });

        return back()->with('success', count($ids) . ' advertisement(s) deleted.');
    }

    /* ════════════════════════════════════════════════
     |  VALIDATION
     * ════════════════════════════════════════════════ */

    protected function validated(Request $request): array
    {
        return $request->validate([
            'title'           => ['required', 'string', 'max:160'],
            'category'        => ['nullable', 'string', 'max:80'],
            'description'     => ['nullable', 'string', 'max:2000'],
            'video_url'       => ['nullable', 'url', 'max:500'],
            'link_url'        => ['nullable', 'url', 'max:500'],
            'cta_text'        => ['nullable', 'string', 'max:50'],
            'image_file'      => ['nullable', 'image', 'max:4096'],
            'gallery_files'   => ['nullable', 'array', 'max:10'],
            'gallery_files.*' => ['image', 'max:4096'],

            'placement'       => ['required', Rule::in(Advertisement::PLACEMENTS)],
            'boost_tier'      => ['nullable', Rule::in(Advertisement::BOOST_TIERS)],
            'sort_order'      => ['nullable', 'integer', 'min:0', 'max:9999'],
            'target_audience' => ['required', Rule::in(Advertisement::AUDIENCES)],

            'starts_at'       => ['nullable', 'date'],
            'ends_at'         => ['nullable', 'date', 'after_or_equal:starts_at'],
            'duration_days'   => ['nullable', 'integer', 'min:1', 'max:3650'],
            'price_type'      => ['nullable', 'string', 'max:30'],
            'price'           => ['nullable', 'numeric', 'min:0'],
            'contact_person'  => ['nullable', 'string', 'max:120'],
            'phone'           => ['nullable', 'string', 'max:40'],
            'whatsapp'        => ['nullable', 'string', 'max:40'],
            'email'           => ['nullable', 'email', 'max:120'],
            'region'          => ['nullable', 'string', 'max:80'],
            'city'            => ['nullable', 'string', 'max:80'],
            'sub_city'        => ['nullable', 'string', 'max:80'],
            'address'         => ['nullable', 'string', 'max:255'],
            'latitude'        => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'       => ['nullable', 'numeric', 'between:-180,180'],
            'visibility'      => ['nullable', 'string', 'max:20'],
            'ad_type'         => ['nullable', 'string', 'max:40'],
            'status'          => ['nullable', 'string', 'max:20'],
            'is_active'       => ['sometimes', 'in:0,1,true,false'],
        ]);
    }
}