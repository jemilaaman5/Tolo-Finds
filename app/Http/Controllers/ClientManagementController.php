<?php

namespace App\Http\Controllers;

use App\Mail\CorporateApprovedMail;
use App\Mail\CorporateRejectedMail;
use App\Models\CorporateClient;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class ClientManagementController extends Controller
{
    public function index(Request $request)
    {
        $query = CorporateClient::with(['user:id,name,email', 'reviewer:id,name'])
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
            'mode'    => 'list',
            'clients' => $query->paginate(20)->withQueryString()->through(fn($c) => $c->toAdminArray()),
            'kpi' => [
                'total'    => CorporateClient::count(),
                'pending'  => CorporateClient::where('status', 'pending')->count(),
                'approved' => CorporateClient::where('status', 'approved')->count(),
                'rejected' => CorporateClient::where('status', 'rejected')->count(),
            ],
            'statuses'   => ['pending', 'approved', 'rejected'],
            'industries' => CorporateClient::query()->whereNotNull('industry')->distinct()->orderBy('industry')->pluck('industry'),
            'cities'     => CorporateClient::query()->whereNotNull('city')->distinct()->orderBy('city')->pluck('city'),
            'filters'    => $request->only(['search', 'status', 'industry', 'city']),
        ]);
    }

    public function show($id)
    {
        $client = CorporateClient::with(['user:id,name,email', 'reviewer:id,name'])->findOrFail($id);

        return Inertia::render('ClientManagement/Index', [
            'mode'   => 'show',
            'client' => $client->toAdminArray(),
        ]);
    }

    /**
     * Preview an uploaded document (license or TIN).
     */
    public function previewDocument($id, string $type)
    {
        abort_unless(in_array($type, ['license_document', 'tin_document', 'logo']), 404);

        $client = CorporateClient::findOrFail($id);
        $path = $client->{$type};

        abort_unless($path, 404, 'No document on file.');
        abort_unless(Storage::disk('public')->exists($path), 404, 'File missing on disk.');

        return response()->file(
            Storage::disk('public')->path($path),
            ['Content-Type' => Storage::disk('public')->mimeType($path) ?? 'application/octet-stream']
        );
    }

    /**
     * Approve a pending corporate client + notify the user.
     */
    public function approve(Request $request, $id)
    {
        $client = CorporateClient::with('user')->findOrFail($id);

        if ($client->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending applications can be approved.']);
        }

        $client->update([
            'status'           => 'approved',
            'approved_at'      => now(),
            'rejected_at'      => null,
            'rejection_reason' => null,
            'reviewed_by'      => Auth::id(),
        ]);

        $user = $client->user;

        if ($user) {
            // 🔔 In-app notification
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $user->id,
                'title'          => 'Corporate Application Approved 🎉',
                'message'        => "Your corporate account for {$client->company_name} has been approved. You can now access corporate features.",
                'type'           => 'info',
                'href'           => 'client-onboarding',
                'user_id'        => Auth::id(),
            ]);

            // 📧 Email
            try {
                Mail::to($user->email)->send(new CorporateApprovedMail($client, $user));
            } catch (\Throwable $e) {
                Log::error('Corporate approval email failed: ' . $e->getMessage());
            }
        }

        return back()->with('success', "{$client->company_name} approved.");
    }

    /**
     * Reject a pending corporate client + notify the user.
     */
    public function reject(Request $request, $id)
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $client = CorporateClient::with('user')->findOrFail($id);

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

        $user = $client->user;

        if ($user) {
            // 🔔 In-app notification
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $user->id,
                'title'          => 'Corporate Application Rejected',
                'message'        => "Your corporate application for {$client->company_name} was rejected. Please review the reason and resubmit.",
                'type'           => 'info',
                'href'           => 'client-onboarding',
                'user_id'        => Auth::id(),
            ]);

            // 📧 Email
            try {
                Mail::to($user->email)->send(
                    new CorporateRejectedMail($client, $user, $validated['reason'])
                );
            } catch (\Throwable $e) {
                Log::error('Corporate rejection email failed: ' . $e->getMessage());
            }
        }

        return back()->with('success', "{$client->company_name} rejected.");
    }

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