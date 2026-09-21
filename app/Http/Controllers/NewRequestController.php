<?php

namespace App\Http\Controllers;

use App\Models\CorporateServiceRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class NewRequestController extends Controller
{
    /**
     * Admin queue: list all corporate service requests.
     */
    public function index(Request $request)
    {
        $query = CorporateServiceRequest::with([
                'corporateClient:id,company_name,contact_name,contact_email,contact_phone,logo',
                'service:id,title,slug,featured_image',
                'createdBy:id,name',
                'reviewedBy:id,name',
                'assignedTo:id,name',
            ])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('request_code', 'like', "%{$search}%")
                        ->orWhere('service_title_snapshot', 'like', "%{$search}%")
                        ->orWhereHas('corporateClient', function ($c) use ($search) {
                            $c->where('company_name', 'like', "%{$search}%");
                        });
                });
            })
            ->when($request->status, fn($q, $s) => $q->where('status', $s))
            ->when($request->priority, fn($q, $p) => $q->where('priority', $p))
            ->when($request->assigned_to, fn($q, $u) => $q->where('assigned_to', $u))
            ->when($request->from_date, fn($q, $d) => $q->whereDate('requested_at', '>=', $d))
            ->when($request->to_date, fn($q, $d) => $q->whereDate('requested_at', '<=', $d))
            ->orderByRaw("CASE status
                WHEN 'submitted' THEN 1
                WHEN 'in_review' THEN 2
                WHEN 'approved' THEN 3
                WHEN 'rejected' THEN 4
                WHEN 'completed' THEN 5
                ELSE 6 END")
            ->orderByDesc('requested_at');

        // KPIs
        $kpi = CorporateServiceRequest::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft")
            ->selectRaw("SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) as submitted")
            ->selectRaw("SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) as in_review")
            ->selectRaw("SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved")
            ->selectRaw("SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected")
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed")
            ->first();

        // Admins / staff available to assign
        $staff = User::select('id', 'name')->orderBy('name')->get();

        return Inertia::render('NewRequest/Index', [
            'mode' => 'list',
            'requests' => $query->paginate(20)->withQueryString()->through(fn($r) => $r->toAdminArray()),
            'kpi' => [
                'total'      => (int) $kpi->total,
                'draft'      => (int) $kpi->draft,
                'submitted'  => (int) $kpi->submitted,
                'in_review'  => (int) $kpi->in_review,
                'approved'   => (int) $kpi->approved,
                'rejected'   => (int) $kpi->rejected,
                'completed'  => (int) $kpi->completed,
            ],
            'statuses' => ['draft', 'submitted', 'in_review', 'approved', 'rejected', 'completed', 'cancelled'],
            'priorities' => ['low', 'normal', 'high', 'urgent'],
            'staff' => $staff,
            'filters' => $request->only(['search', 'status', 'priority', 'assigned_to', 'from_date', 'to_date']),
        ]);
    }

    /**
     * Admin detail view.
     */
    public function show($id)
    {
        $req = CorporateServiceRequest::with([
                'corporateClient',
                'service:id,title,slug,featured_image,price,price_type',
                'createdBy:id,name',
                'reviewedBy:id,name',
                'assignedTo:id,name',
            ])
            ->findOrFail($id);

        return Inertia::render('NewRequest/Index', [
            'mode' => 'show',
            'request' => $req->toAdminArray(),
            'staff' => User::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    /**
     * Approve a request.
     */
    public function approve(Request $request, $id)
    {
        $validated = $request->validate([
            'estimated_cost' => ['nullable', 'numeric', 'min:0'],
            'admin_notes'    => ['nullable', 'string', 'max:2000'],
            'assigned_to'    => ['nullable', 'exists:users,id'],
        ]);

        $req = CorporateServiceRequest::findOrFail($id);

        if (!in_array($req->status, ['submitted', 'in_review'], true)) {
            return back()->withErrors(['error' => 'Only Submitted or In Review requests can be approved.']);
        }

        $req->update([
            'status'         => 'approved',
            'approved_at'    => now(),
            'reviewed_at'    => now(),
            'reviewed_by'    => Auth::id(),
            'rejected_at'    => null,
            'rejection_reason' => null,
            'estimated_cost' => $validated['estimated_cost'] ?? $req->estimated_cost,
            'admin_notes'    => $validated['admin_notes'] ?? $req->admin_notes,
            'assigned_to'    => $validated['assigned_to'] ?? $req->assigned_to,
        ]);

        return back()->with('success', "Request {$req->request_code} approved.");
    }

    /**
     * Reject a request.
     */
    public function reject(Request $request, $id)
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $req = CorporateServiceRequest::findOrFail($id);

        if (!in_array($req->status, ['submitted', 'in_review'], true)) {
            return back()->withErrors(['error' => 'Only Submitted or In Review requests can be rejected.']);
        }

        $req->update([
            'status'           => 'rejected',
            'rejected_at'      => now(),
            'reviewed_at'      => now(),
            'reviewed_by'      => Auth::id(),
            'approved_at'      => null,
            'rejection_reason' => $validated['reason'],
        ]);

        return back()->with('success', "Request {$req->request_code} rejected.");
    }

    /**
     * Move to In Review.
     */
    public function startReview($id)
    {
        $req = CorporateServiceRequest::findOrFail($id);

        if ($req->status !== 'submitted') {
            return back()->withErrors(['error' => 'Only Submitted requests can move to In Review.']);
        }

        $req->update([
            'status'      => 'in_review',
            'reviewed_by' => Auth::id(),
            'reviewed_at' => now(),
        ]);

        return back()->with('success', "Request {$req->request_code} is now under review.");
    }

    /**
     * Mark as completed.
     */
    public function complete(Request $request, $id)
    {
        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $req = CorporateServiceRequest::findOrFail($id);

        if ($req->status !== 'approved') {
            return back()->withErrors(['error' => 'Only Approved requests can be marked as Completed.']);
        }

        $req->update([
            'status'       => 'completed',
            'completed_at' => now(),
            'admin_notes'  => $validated['admin_notes'] ?? $req->admin_notes,
        ]);

        return back()->with('success', "Request {$req->request_code} marked as completed.");
    }

    /**
     * Assign / reassign to a staff member.
     */
    public function assign(Request $request, $id)
    {
        $validated = $request->validate([
            'assigned_to' => ['required', 'exists:users,id'],
        ]);

        $req = CorporateServiceRequest::findOrFail($id);

        $req->update(['assigned_to' => $validated['assigned_to']]);

        return back()->with('success', "Request {$req->request_code} assigned.");
    }

    /**
     * Update admin notes only.
     */
    public function updateNotes(Request $request, $id)
    {
        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $req = CorporateServiceRequest::findOrFail($id);
        $req->update(['admin_notes' => $validated['admin_notes'] ?? null]);

        return back()->with('success', 'Notes saved.');
    }
}