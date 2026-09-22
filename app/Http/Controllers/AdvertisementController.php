<?php

namespace App\Http\Controllers;

use App\Models\Advertisement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AdvertisementController extends Controller
{
    public const PLACEMENTS = ['home_top', 'home_bottom', 'sidebar', 'services_top', 'blog_top'];
    public const AUDIENCES  = ['all', 'client', 'provider'];

    public function index(Request $request)
    {
        $search    = trim((string) $request->get('search', ''));
        $status    = $request->get('status', 'all');
        $placement = $request->get('placement', 'all');
        $sort      = $request->get('sort', 'latest');

        $query = Advertisement::query()->with('creator:id,name');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status === 'active')   $query->where('is_active', true);
        if ($status === 'inactive') $query->where('is_active', false);

        if ($placement !== 'all') $query->where('placement', $placement);

        match ($sort) {
            'oldest' => $query->oldest(),
            'title'  => $query->orderBy('title'),
            'views'  => $query->orderByDesc('impressions'),
            default  => $query->latest(),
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
                'sort'      => $sort,
            ],
            'placements' => self::PLACEMENTS,
            'audiences'  => self::AUDIENCES,
            'stats' => [
                'total'      => Advertisement::count(),
                'active'     => Advertisement::where('is_active', true)->count(),
                'inactive'   => Advertisement::where('is_active', false)->count(),
                'impressions'=> Advertisement::sum('impressions'),
                'clicks'     => Advertisement::sum('clicks'),
            ],
        ]);
    }

    public function create()
    {
        return Inertia::render('Advertisement/Create', [
            'placements' => self::PLACEMENTS,
            'audiences'  => self::AUDIENCES,
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        if ($request->hasFile('image_file')) {
            $data['image'] = $request->file('image_file')->store('advertisements', 'public');
        }

        $data['created_by'] = Auth::id();

        $ad = Advertisement::create($data);

        return redirect()
            ->route('advertisement.index')
            ->with('success', "Advertisement \"{$ad->title}\" created.");
    }

    public function edit(Advertisement $advertisement)
    {
        return Inertia::render('Advertisement/Edit', [
            'advertisement' => $advertisement->toAdminArray(),
            'placements'    => self::PLACEMENTS,
            'audiences'     => self::AUDIENCES,
        ]);
    }

    public function update(Request $request, Advertisement $advertisement)
    {
        $data = $this->validated($request, $advertisement->id);

        if ($request->hasFile('image_file')) {
            if ($advertisement->image && ! str_starts_with($advertisement->image, 'http')) {
                Storage::disk('public')->delete($advertisement->image);
            }
            $data['image'] = $request->file('image_file')->store('advertisements', 'public');
        }

        $advertisement->update($data);

        return redirect()
            ->route('advertisement.index')
            ->with('success', "Advertisement \"{$advertisement->title}\" updated.");
    }

    public function destroy(Advertisement $advertisement)
    {
        if ($advertisement->image && ! str_starts_with($advertisement->image, 'http')) {
            Storage::disk('public')->delete($advertisement->image);
        }

        $title = $advertisement->title;
        $advertisement->delete();

        return back()->with('success', "Advertisement \"{$title}\" deleted.");
    }

    public function click(Advertisement $advertisement)
    {
        $advertisement->recordClick();
        $url = $advertisement->link_url ?: '/';
        return redirect()->away($url);
    }

    protected function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'title'           => ['required', 'string', 'max:200'],
            'slug'            => ['nullable', 'string', 'max:200', Rule::unique('advertisements', 'slug')->ignore($ignoreId)],
            'description'     => ['nullable', 'string', 'max:2000'],
            'image'           => ['nullable', 'string', 'max:2048'],
            'image_file'      => ['nullable', 'image', 'max:4096'],
            'video_url'       => ['nullable', 'url', 'max:2048'],
            'link_url'        => ['nullable', 'url', 'max:2048'],
            'cta_text'        => ['nullable', 'string', 'max:50'],
            'placement'       => ['required', Rule::in(self::PLACEMENTS)],
            'target_audience' => ['required', Rule::in(self::AUDIENCES)],
            'starts_at'       => ['nullable', 'date'],
            'ends_at'         => ['nullable', 'date', 'after_or_equal:starts_at'],
            'sort_order'      => ['nullable', 'integer', 'min:0', 'max:99999'],
            'is_active'       => ['boolean'],
        ]);

        $data['slug'] = ! empty($data['slug'])
            ? Str::slug($data['slug'])
            : Str::slug($data['title']);

        unset($data['image_file']);

        return $data;
    }
}