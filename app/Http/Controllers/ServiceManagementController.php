<?php

namespace App\Http\Controllers;

use App\Models\ProviderCustomService;
use App\Models\ServiceCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ServiceManagementController extends Controller
{
    /* ─────────── INDEX ─────────── */

    public function index(Request $request): Response
    {
        $userId = Auth::id();

        $search   = trim((string) $request->get('search', ''));
        $status   = $request->get('status', 'all');
        $category = $request->get('category');

        $query = ProviderCustomService::query()
            ->ownedBy($userId)
            ->with('category:id,name');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('custom_service_id', 'like', "%{$search}%");
            });
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        if ($category) {
            $query->where('category_id', $category);
        }

        $services = $query->latest()->paginate(12)->withQueryString()->through(
            fn (ProviderCustomService $s) => $s->toProviderArray()
        );

        return Inertia::render('ProviderServices/Index', [
            'services'   => $services,
            'filters'    => [
                'search'   => $search,
                'status'   => $status,
                'category' => $category,
            ],
            'categories' => ServiceCategory::orderBy('name')->get(['id', 'name'])->toArray(),
            'stats'      => [
                'total'    => ProviderCustomService::ownedBy($userId)->count(),
                'active'   => ProviderCustomService::ownedBy($userId)->where('is_active', true)->count(),
                'inactive' => ProviderCustomService::ownedBy($userId)->where('is_active', false)->count(),
            ],
        ]);
    }

    /* ─────────── CREATE ─────────── */

    public function create(): Response
    {
        return Inertia::render('ProviderServices/Create', [
            'categories' => ServiceCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    /* ─────────── STORE ─────────── */

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $data['provider_user_id']  = Auth::id();
        $data['custom_service_id'] = ProviderCustomService::generateCustomId();

        $service = ProviderCustomService::create($data);

        return redirect()
            ->route('provider-services.index')
            ->with('success', "Service \"{$service->name}\" created.");
    }

    /* ─────────── EDIT ─────────── */

    public function edit(ProviderCustomService $service): Response
    {
        abort_unless($service->provider_user_id === Auth::id(), 403);

        return Inertia::render('ProviderServices/Edit', [
            'service'    => $service->load('category:id,name')->toProviderArray(),
            'categories' => ServiceCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    /* ─────────── UPDATE ─────────── */

    public function update(Request $request, ProviderCustomService $service)
    {
        abort_unless($service->provider_user_id === Auth::id(), 403);

        $service->update($this->validated($request));

        return redirect()
            ->route('provider-services.index')
            ->with('success', "Service \"{$service->name}\" updated.");
    }

    /* ─────────── DESTROY ─────────── */

    public function destroy(ProviderCustomService $service)
    {
        abort_unless($service->provider_user_id === Auth::id(), 403);

        $name = $service->name;
        $service->delete();

        return back()->with('success', "Service \"{$name}\" deleted.");
    }

    /* ─────────── Validation ─────────── */

    protected function validated(Request $request): array
    {
        return $request->validate([
            'name'           => ['required', 'string', 'max:160'],
            'emoji'          => ['nullable', 'string', 'max:16'],
            'description'    => ['nullable', 'string', 'max:2000'],
            'category_id'    => ['nullable', 'exists:service_categories,id'],
            'subcategory_id' => ['nullable', 'integer'],
            'price_etb'      => ['nullable', 'numeric', 'min:0'],
            'is_active'      => ['sometimes', 'in:0,1,true,false'],
        ]);
    }
}