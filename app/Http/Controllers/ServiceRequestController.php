<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use App\Models\CorporateServiceRequest;
use App\Models\Notification;
use App\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ServiceRequestController extends Controller
{
    /**
     * Helper: fetch the currently authenticated user's corporate client.
     */
    private function myCorporateClient(): ?CorporateClient
    {
        return CorporateClient::where('user_id', Auth::id())
            ->where('status', 'approved')
            ->first();
    }

    /**
     * List my corporate service requests.
     */
    public function index(Request $request)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return Inertia::render('ServiceRequest/Index', [
                'mode' => 'list',
                'needsApproval' => true,
                'requests' => null,
                'kpi' => null,
                'filters' => [],
            ]);
        }

        $query = CorporateServiceRequest::with([
                'service:id,title,slug,featured_image',
                'createdBy:id,name',
            ])
            ->where('corporate_client_id', $client->id)
            ->when($request->search, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('request_code', 'like', "%{$search}%")
                        ->orWhere('service_title_snapshot', 'like', "%{$search}%");
                });
            })
            ->when($request->status, fn($q, $s) => $q->where('status', $s))
            ->when($request->priority, fn($q, $p) => $q->where('priority', $p))
            ->orderByDesc('requested_at');

        $kpi = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft")
            ->selectRaw("SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) as submitted")
            ->selectRaw("SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) as in_review")
            ->selectRaw("SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved")
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw("SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected")
            ->first();

        return Inertia::render('ServiceRequest/Index', [
            'mode' => 'list',
            'needsApproval' => false,
            'requests' => $query->paginate(15)->withQueryString()->through(fn($r) => $r->toSelfArray()),
            'kpi' => [
                'total'      => (int) $kpi->total,
                'draft'      => (int) $kpi->draft,
                'submitted'  => (int) $kpi->submitted,
                'in_review'  => (int) $kpi->in_review,
                'approved'   => (int) $kpi->approved,
                'completed'  => (int) $kpi->completed,
                'rejected'   => (int) $kpi->rejected,
            ],
            'statuses' => ['draft', 'submitted', 'in_review', 'approved', 'rejected', 'completed', 'cancelled'],
            'priorities' => ['low', 'normal', 'high', 'urgent'],
            'filters' => $request->only(['search', 'status', 'priority']),
        ]);
    }

    /**
     * Show the create form.
     */
    public function create()
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return redirect()
                ->route('client-onboarding.index')
                ->with('error', 'You need an approved corporate account to submit service requests.');
        }

        return Inertia::render('ServiceRequest/Index', [
            'mode' => 'create',
            'client' => $client->toSelfArray(),
            'services' => $this->serviceOptions(),
        ]);
    }

    /**
     * Store a new service request.
     */
    public function store(Request $request)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return back()->withErrors(['error' => 'No approved corporate account found.']);
        }

        $validated = $request->validate([
            'service_id'          => ['required', 'exists:services,id'],
            'service_description' => ['nullable', 'string', 'max:2000'],
            'priority'            => ['required', 'in:low,normal,high,urgent'],
            'location'            => ['nullable', 'string', 'max:255'],
            'preferred_date'      => ['nullable', 'date', 'after_or_equal:today'],
            'status'              => ['required', 'in:draft,submitted'],
        ]);

        DB::beginTransaction();
        try {
            $service = Service::with('category')->findOrFail($validated['service_id']);

            $req = CorporateServiceRequest::create([
                'request_code'           => CorporateServiceRequest::nextCode(),
                'corporate_client_id'    => $client->id,
                'service_id'             => $service->id,
                'service_title_snapshot' => $service->title,
                'price_snapshot'         => $service->price ?? 0,
                'price_type_snapshot'    => $service->price_type,
                'service_description'    => $validated['service_description'] ?? null,
                'service_category'       => $service->category?->name,
                'priority'               => $validated['priority'],
                'location'               => $validated['location'] ?? null,
                'preferred_date'         => $validated['preferred_date'] ?? null,
                'requested_at'           => now(),
                'estimated_cost'         => $service->price ?? 0,
                'status'                 => $validated['status'],
                'created_by'             => Auth::id(),
                'submitted_at'           => $validated['status'] === 'submitted' ? now() : null,
            ]);

            DB::commit();

            // 🔔 Notify the Marketing role (in-app only)
            Notification::send([
                'scope'       => 'role',
                'target_role' => 'Marketing',
                'title'       => $validated['status'] === 'submitted'
                    ? 'New Corporate Service Request'
                    : 'Corporate Request Drafted',
                'message'     => $validated['status'] === 'submitted'
                    ? "{$client->company_name} submitted request {$req->request_code} for {$req->service_title_snapshot}."
                    : "{$client->company_name} drafted request {$req->request_code} for {$req->service_title_snapshot}.",
                'type'        => 'info',
                'href'        => "service-request/{$req->request_id}",
                'user_id'     => null,
            ]);

            return redirect()
                ->route('service-request.show', $req->request_id)
                ->with('success', "Request {$req->request_code} " .
                    ($validated['status'] === 'submitted' ? 'submitted.' : 'saved as draft.'));
        } catch (\Throwable $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Failed to save: ' . $e->getMessage()]);
        }
    }

    /**
     * Show a single request (client-side).
     */
    public function show($id)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return redirect()->route('service-request.index');
        }

        $req = CorporateServiceRequest::with([
                'service:id,title,slug,featured_image,price,price_type',
                'createdBy:id,name',
                'reviewedBy:id,name',
            ])
            ->where('corporate_client_id', $client->id)
            ->findOrFail($id);

        return Inertia::render('ServiceRequest/Index', [
            'mode' => 'show',
            'request' => $req->toSelfArray(),
        ]);
    }

    /**
     * Edit a draft request.
     */
    public function edit($id)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return redirect()->route('service-request.index');
        }

        $req = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->findOrFail($id);

        if ($req->status !== 'draft') {
            return redirect()
                ->route('service-request.show', $req->request_id)
                ->withErrors(['error' => 'Only Draft requests can be edited.']);
        }

        return Inertia::render('ServiceRequest/Index', [
            'mode' => 'edit',
            'client' => $client->toSelfArray(),
            'services' => $this->serviceOptions(),
            'request' => $req->toSelfArray(),
        ]);
    }

    /**
     * Update a draft request.
     */
    public function update(Request $request, $id)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return back()->withErrors(['error' => 'No approved corporate account found.']);
        }

        $req = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->findOrFail($id);

        if ($req->status !== 'draft') {
            return back()->withErrors(['error' => 'Only Draft requests can be edited.']);
        }

        $validated = $request->validate([
            'service_id'          => ['required', 'exists:services,id'],
            'service_description' => ['nullable', 'string', 'max:2000'],
            'priority'            => ['required', 'in:low,normal,high,urgent'],
            'location'            => ['nullable', 'string', 'max:255'],
            'preferred_date'      => ['nullable', 'date', 'after_or_equal:today'],
            'status'              => ['required', 'in:draft,submitted'],
        ]);

        DB::beginTransaction();
        try {
            $service = Service::with('category')->findOrFail($validated['service_id']);

            $wasDraft = $req->status === 'draft';
            $becomingSubmitted = $validated['status'] === 'submitted';

            $req->update([
                'service_id'             => $service->id,
                'service_title_snapshot' => $service->title,
                'price_snapshot'         => $service->price ?? 0,
                'price_type_snapshot'    => $service->price_type,
                'service_description'    => $validated['service_description'] ?? null,
                'service_category'       => $service->category?->name,
                'priority'               => $validated['priority'],
                'location'               => $validated['location'] ?? null,
                'preferred_date'         => $validated['preferred_date'] ?? null,
                'estimated_cost'         => $service->price ?? 0,
                'status'                 => $validated['status'],
                'submitted_at'           => $validated['status'] === 'submitted'
                    ? ($req->submitted_at ?? now())
                    : $req->submitted_at,
            ]);

            DB::commit();

            // 🔔 Notify Marketing only when the draft is actually submitted
            if ($wasDraft && $becomingSubmitted) {
                Notification::send([
                    'scope'       => 'role',
                    'target_role' => 'Marketing',
                    'title'       => 'New Corporate Service Request',
                    'message'     => "{$client->company_name} submitted request {$req->request_code} for {$req->service_title_snapshot}.",
                    'type'        => 'info',
                    'href'        => "service-request/{$req->request_id}",
                    'user_id'     => null,
                ]);
            }

            return redirect()
                ->route('service-request.show', $req->request_id)
                ->with('success', $validated['status'] === 'submitted'
                    ? "Request {$req->request_code} submitted for review."
                    : "Request {$req->request_code} updated.");
        } catch (\Throwable $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Failed to update: ' . $e->getMessage()]);
        }
    }

    /**
     * Submit a draft request for review.
     */
    public function submit($id)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return back()->withErrors(['error' => 'No approved corporate account.']);
        }

        $req = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->findOrFail($id);

        if ($req->status !== 'draft') {
            return back()->withErrors(['error' => 'Only Draft requests can be submitted.']);
        }

        $req->update([
            'status'       => 'submitted',
            'submitted_at' => now(),
        ]);

        // 🔔 Notify the Marketing role
        Notification::send([
            'scope'       => 'role',
            'target_role' => 'Marketing',
            'title'       => 'New Corporate Service Request',
            'message'     => "{$client->company_name} submitted request {$req->request_code} for {$req->service_title_snapshot}.",
            'type'        => 'info',
            'href'        => "service-request/{$req->request_id}",
            'user_id'     => null,
        ]);

        return back()->with('success', "Request {$req->request_code} submitted for review.");
    }

    /**
     * Cancel a request (draft or submitted only).
     */
    public function cancel($id)
    {
        $client = $this->myCorporateClient();

        if (!$client) {
            return back()->withErrors(['error' => 'No approved corporate account.']);
        }

        $req = CorporateServiceRequest::where('corporate_client_id', $client->id)
            ->findOrFail($id);

        if (!in_array($req->status, ['draft', 'submitted'])) {
            return back()->withErrors([
                'error' => 'Only Draft or Submitted requests can be cancelled.',
            ]);
        }

        $req->update(['status' => 'cancelled']);

        return back()->with('success', "Request {$req->request_code} cancelled.");
    }

    /**
     * Shared: service options for the picker.
     */
    private function serviceOptions()
    {
        return Service::query()
            ->where('status', true)
            ->with('category:id,name')
            ->orderBy('title')
            ->get()
            ->map(fn($s) => [
                'id'             => $s->id,
                'title'          => $s->title,
                'slug'           => $s->slug,
                'description'    => $s->description,
                'featured_image' => $s->featuredImageUrl(),
                'price'          => $s->price !== null ? (float) $s->price : null,
                'price_type'     => $s->price_type,
                'category'       => $s->category?->only(['id', 'name']),
            ]);
    }
}