<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use App\Models\ProviderCustomService;
use App\Models\ServiceCategory;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Services\Order\BookingAlertService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ServiceRequestController extends Controller
{
    /**
     * Check if user has an approved corporate client account.
     * Flashes a message if they don't so the frontend can show an alert.
     */
    private function requireCorporateClient(): ?CorporateClient
    {
        $client = CorporateClient::where('user_id', Auth::id())
            ->where('status', 'approved')
            ->first();

        if (!$client) {
            $existing = CorporateClient::where('user_id', Auth::id())->first();
            
            $message = $existing 
                ? 'Your corporate account is currently under review. You will be able to request services once approved.'
                : 'You must complete and verify a corporate account before you can request services.';

            session()->flash('verification_required', $message);
        }

        return $client;
    }

   public function index(Request $request)
{
    // 1. Check if approved
    $isApproved = CorporateClient::where('user_id', Auth::id())
        ->where('status', 'approved')
        ->exists();

    // 2. Fetch their requests (will be empty if they haven't made any)
    $query = ServiceOrder::queryActive()
        ->where('user_id', Auth::id())
        ->when($request->search, function ($q, $search) {
            $q->where(function ($sub) use ($search) {
                $sub->where('id', 'like', "%{$search}%")
                    ->orWhere('service_name', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%");
            });
        })
        ->when($request->status, fn($q, $s) => $q->where('status', $s))
        ->orderByDesc('created_at');

    // 3. Return the page, passing isApproved
    return Inertia::render('ServiceRequest/Index', [
        'requests' => $query->paginate(20)->withQueryString()->through(fn($order) => $order->toApiPayload()),
        'filters' => $request->only(['search', 'status']),
        'statuses' => ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'],
        'isApproved' => $isApproved, 
    ]);
}
    public function create()
    {
        if (!$this->requireCorporateClient()) {
            return redirect()->route('dashboard');
        }

        $categories = ServiceCategory::active()
            ->root()
            ->with(['providerServices' => function($query) {
                $query->where('is_active', true)
                      ->select('id', 'category_id', 'provider_user_id', 'name', 'price_etb');
            }])
            ->select('id', 'name', 'emoji')
            ->get();

        return Inertia::render('ServiceRequest/Create', [
            'categories' => $categories,
        ]);
    }

    public function store(Request $request)
    {
        if (!$this->requireCorporateClient()) {
            return redirect()->route('dashboard');
        }

        // 1. Validate the incoming request
        $validated = $request->validate([
            'category_id'   => ['required', 'exists:service_categories,id'],
            'service_id'    => ['required', 'exists:provider_custom_services,id'],
            'address'       => ['required', 'string', 'max:500'],
            'notes'         => ['nullable', 'string', 'max:2000'],
            'preferred_at'  => ['nullable', 'date'],
        ]);

        // 2. Fetch the service directly from the database
        $service = ProviderCustomService::findOrFail($validated['service_id']);
        $category = ServiceCategory::find($validated['category_id']);
        
        // 3. Extract provider info
        $provider = User::find($service->provider_user_id);
        
        $orderId = 'ORD-' . strtoupper(Str::random(6));

        $order = ServiceOrder::create([
            'id'               => $orderId,
            'user_id'          => Auth::id(),
            'service_item_id'  => $service->custom_service_id ?? ('CORP-' . Str::upper(Str::random(8))),
            'service_name'     => $service->name,
            'category_title'   => $category->name,
            'category_emoji'   => $category->emoji,
            'address'          => $validated['address'],
            'notes'            => $validated['notes'] ?? null,
            'preferred_at'     => $validated['preferred_at'] ?? null,
            'status'           => 'pending',
            
            'price_etb'        => $service->price_etb ?? 0,
            'provider_user_id' => $service->provider_user_id,
            'provider_name'    => $provider?->full_name,
            'provider_phone'   => $provider?->phone,
            
            'is_live_location' => false,
            'top_up_paid'      => false,
            'completion_ad_seen' => false,
        ]);

        try {
            app(BookingAlertService::class)->alertAssignedProviders($order);
        } catch (\Throwable $e) {
            Log::error('Failed to alert provider for order ' . $order->id . ': ' . $e->getMessage());
        }

        return redirect()
            ->route('service-request.show', $order->id)
            ->with('success', 'Service request submitted. The provider has been notified.');
    }

    public function show($id)
    {
        if (!$this->requireCorporateClient()) {
            return redirect()->route('dashboard');
        }

        $order = ServiceOrder::queryActive()
            ->where('user_id', Auth::id())
            ->with(['provider:id,full_name,phone', 'statusLogs'])
            ->findOrFail($id);

        return Inertia::render('ServiceRequest/Show', [
            'request' => $order->toApiPayload(),
        ]);
    }

    public function cancel($id)
    {
        if (!$this->requireCorporateClient()) {
            return redirect()->route('dashboard');
        }

        $order = ServiceOrder::queryActive()
            ->where('user_id', Auth::id())
            ->findOrFail($id);

        if (!in_array($order->status, ['pending', 'accepted'])) {
            return back()->withErrors(['error' => 'Only pending or accepted requests can be cancelled.']);
        }

        $order->update(['status' => 'cancelled']);

        if (method_exists($order, 'statusLogs')) {
            $order->statusLogs()->create([
                'status' => 'cancelled',
                'note' => 'Cancelled by Corporate Client',
                'changed_by' => Auth::id()
            ]);
        }

        return back()->with('success', 'Request cancelled successfully.');
    }
}