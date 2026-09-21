<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ClientManagementController extends Controller
{
    /**
     * List all corporate clients with filters.
     */
    public function index(Request $request)
    {
        $query = CorporateClient::with([
                'user:id,name,email',
                'reviewer:id,name',
            ])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('company_name', 'like', "%{$search}%")
                        ->orWhere('legal_name', 'like', "%{$search}%")
                        ->orWhere('tin_number', 'like', "%{$search}%")
                        ->orWhere('contact_name', 'like', "%{$search}%")
                        ->orWhere('contact_email', 'like', "%{$search}%");
                });
            })
            ->when($request->status, fn($q, $s) => $q->where('status', $s))
            ->when($request->industry, fn($q, $i) => $q->where('industry', $i))
            ->when($request->city, fn($q, $c) => $q->where('city', $c))
            ->orderByDesc('created_at');

        return Inertia::render('ClientManagement/Index', [
            'mode' => 'list',
            'clients' => $query->paginate(20)->withQueryString()->through(fn($c) => $c->toAdminArray()),
            'kpi' => [
                'total'     => CorporateClient::count(),
                'pending'   => CorporateClient::where('status', 'pending')->count(),
                'approved'  => CorporateClient::where('status', 'approved')->count(),
                'rejected'  => CorporateClient::where('status', 'rejected')->count(),
            ],
            'statuses'   => ['pending', 'approved', 'rejected'],
            'industries' => CorporateClient::query()
                ->whereNotNull('industry')
                ->distinct()
                ->orderBy('industry')
                ->pluck('industry'),
            'cities'     => CorporateClient::query()
                ->whereNotNull('city')
                ->distinct()
                ->orderBy('city')
                ->pluck('city'),
            'filters'    => $request->only(['search', 'status', 'industry', 'city']),
        ]);
    }

    /**
     * Detail view of a single corporate client.
     */
    public function show($id)
    {
        $client = CorporateClient::with([
                'user:id,name,email',
                'reviewer:id,name',
            ])
            ->findOrFail($id);

        return Inertia::render('ClientManagement/Index', [
            'mode' => 'show',
            'client' => $client->toAdminArray(),
        ]);
    }

    /**
     * Approve a pending corporate client.
     */
    public function approve(Request $request, $id)
    {
        $client = CorporateClient::findOrFail($id);

        if ($client->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending applications can be approved.']);
        }

        $client->update([
            'status'      => 'approved',
            'approved_at' => now(),
            'rejected_at' => null,
            'rejection_reason' => null,
            'reviewed_by' => Auth::id(),
        ]);

        return back()->with('success', "{$client->company_name} approved.");
    }

    /**
     * Reject a pending corporate client.
     */
    public function reject(Request $request, $id)
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $client = CorporateClient::findOrFail($id);

        if ($client->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending applications can be rejected.']);
        }

        $client->update([
            'status'           => 'rejected',
            'rejected_at'      => now(),
            'approved_at'      => null,
            'rejection_reason' => $validated['reason'],
            'reviewed_by'      => Auth::id(),
        ]);

        return back()->with('success', "{$client->company_name} rejected.");
    }

    /**
     * Save admin notes on a client (optional).
     */
    public function updateNotes(Request $request, $id)
    {
        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $client = CorporateClient::findOrFail($id);
        $client->update(['admin_notes' => $validated['admin_notes'] ?? null]);

        return back()->with('success', 'Notes saved.');
    }
}