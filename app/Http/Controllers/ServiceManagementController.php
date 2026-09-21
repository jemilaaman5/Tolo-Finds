<?php

namespace App\Http\Controllers;

use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $search   = trim((string) $request->get('search', ''));
        $status   = $request->get('status', 'all');   // all | active | inactive
        $category = $request->get('category');
        $sort     = $request->get('sort', 'order');   // order | latest | oldest | title | price

        $query = Service::query()->with(['category:id,name']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status === 'active') {
            $query->where('status', true);
        } elseif ($status === 'inactive') {
            $query->where('status', false);
        }

        if ($category) {
            $query->where('service_category_id', $category);
        }

        match ($sort) {
            'latest' => $query->latest(),
            'oldest' => $query->oldest(),
            'title'  => $query->orderBy('title'),
            'price'  => $query->orderByDesc('price'),
            default  => $query->orderBy('sort_order')->orderBy('title'),
        };

        $services = $query->paginate(12)->withQueryString()->through(
            fn (Service $s) => $s->toAdminArray()
        );

        return Inertia::render('ServiceManagement/Index', [
            'services' => $services,
            'filters' => [
                'search'   => $search,
                'status'   => $status,
                'category' => $category,
                'sort'     => $sort,
            ],
            'categories' => ServiceCategory::orderBy('name')
                ->get(['id', 'name'])
                ->toArray(),
            'stats' => [
                'total'    => Service::count(),
                'active'   => Service::where('status', true)->count(),
                'inactive' => Service::where('status', false)->count(),
                'featured' => Service::where('is_featured', true)->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('ServiceManagement/Create', [
            'categories' => ServiceCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        if ($request->hasFile('featured_image_file')) {
            $data['featured_image'] = $request->file('featured_image_file')
                ->store('services', 'public');
        }

        $service = Service::create($data);

        return redirect()
            ->route('service-management.index')
            ->with('success', "Service \"{$service->title}\" created successfully.");
    }

    public function edit(Service $service): Response
    {
        return Inertia::render('ServiceManagement/Edit', [
            'service'    => $service->load('category:id,name')->toAdminArray(),
            'categories' => ServiceCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Service $service)
    {
        $data = $this->validated($request, $service->id);

        if ($request->hasFile('featured_image_file')) {
            if ($service->featured_image && ! str_starts_with($service->featured_image, 'http')) {
                Storage::disk('public')->delete($service->featured_image);
            }
            $data['featured_image'] = $request->file('featured_image_file')
                ->store('services', 'public');
        }

        $service->update($data);

        return redirect()
            ->route('service-management.index')
            ->with('success', "Service \"{$service->title}\" updated successfully.");
    }

    public function destroy(Service $service)
    {
        if ($service->featured_image && ! str_starts_with($service->featured_image, 'http')) {
            Storage::disk('public')->delete($service->featured_image);
        }

        $title = $service->title;
        $service->delete();

        return back()->with('success', "Service \"{$title}\" deleted.");
    }

    /* ---------------- Helpers ---------------- */

    protected function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'title'               => ['required', 'string', 'max:255'],
            'slug'                => [
                'nullable', 'string', 'max:255',
                Rule::unique('services', 'slug')->ignore($ignoreId),
            ],
            'description'         => ['nullable', 'string'],
            'featured_image'      => ['nullable', 'string', 'max:2048'],
            'featured_image_file' => ['nullable', 'image', 'max:4096'],
            'gallery'             => ['nullable', 'array'],
            'gallery.*'           => ['string', 'max:2048'],
            'service_category_id' => ['nullable', 'exists:service_categories,id'],
            'price'               => ['nullable', 'numeric', 'min:0'],
            'price_type'          => ['nullable', Rule::in(['fixed', 'hourly', 'daily', 'monthly', 'custom'])],
            'features'            => ['nullable', 'array'],
            'features.*'          => ['string', 'max:255'],
            'technologies'        => ['nullable', 'array'],
            'technologies.*'      => ['string', 'max:100'],
            'is_featured'         => ['boolean'],
            'sort_order'          => ['nullable', 'integer', 'min:0', 'max:99999'],
            'status'              => ['boolean'],
        ]);

        $data['slug'] = ! empty($data['slug'])
            ? Str::slug($data['slug'])
            : Str::slug($data['title']);

        unset($data['featured_image_file']);

        return $data;
    }
}