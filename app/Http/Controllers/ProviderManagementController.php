<?php

namespace App\Http\Controllers;

use App\Mail\ApplicationApprovedMail;
use App\Mail\ApplicationRejectedMail;
use App\Models\Notification;
use App\Models\Provider;
use App\Models\ProviderDocument;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProviderManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->get('search', ''));
        $status = $request->get('status', 'all'); // all | pending | under_review | approved | rejected
        $sort   = $request->get('sort', 'latest'); // latest | oldest | name

        $query = Provider::query()
            ->with([
                'user:id,name,email',
                'service:id,title,slug',
                'primaryPaymentMethod',
            ]);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('id_number', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($u) use ($search) {
                      $u->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                  })
                  ->orWhereHas('service', function ($s) use ($search) {
                      $s->where('title', 'like', "%{$search}%");
                  });
            });
        }

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        match ($sort) {
            'oldest' => $query->oldest(),
            'name'   => $query->orderBy('id_number'),
            default  => $query->latest('submitted_at')->latest(),
        };

        $providers = $query->paginate(15)->withQueryString()->through(
            fn (Provider $p) => $this->transformForList($p)
        );

        return Inertia::render('ProviderManagement/Index', [
            'providers' => $providers,
            'filters'   => [
                'search' => $search,
                'status' => $status,
                'sort'   => $sort,
            ],
            'stats' => [
                'total'        => Provider::count(),
                'pending'      => Provider::where('status', 'pending')->count(),
                'under_review' => Provider::where('status', 'under_review')->count(),
                'approved'     => Provider::where('status', 'approved')->count(),
                'rejected'     => Provider::where('status', 'rejected')->count(),
            ],
        ]);
    }

    public function show(Provider $provider): Response
    {
        $provider->load([
            'user:id,name,email',
            'service:id,title,slug',
            'documents',
            'paymentMethods',
            'primaryPaymentMethod',
        ]);

        return Inertia::render('ProviderManagement/Show', [
            'provider' => $this->transformForShow($provider),
        ]);
    }

    /**
     * Approve a provider application.
     * 🔒 Only `under_review` → can be approved.
     */
    public function approve(Request $request, Provider $provider)
    {
        if ($provider->status !== 'under_review') {
            return back()->with('error', 'Only applications under review can be approved.');
        }

        $provider->update([
            'status'           => 'approved',
            'approved_at'      => now(),
            'reviewed_by'      => $request->user()->id,
            'rejection_reason' => null,
        ]);

        $providerUser = $provider->user;

        // 🔔 In-app notification for the provider → status page
        Notification::send([
            'scope'          => 'user',
            'target_user_id' => $providerUser->id,
            'title'          => 'Application Approved 🎉',
            'message'        => 'Your provider application has been approved. You can now receive bookings!',
            'type'           => 'info',
            'href'           => 'new-applications/status',
            'user_id'        => Auth::id(),
        ]);

        // 📧 Email the provider
        try {
            Mail::to($providerUser->email)->send(
                new ApplicationApprovedMail($provider, $providerUser)
            );
        } catch (\Exception $e) {
            Log::error('Failed to send approval email: ' . $e->getMessage());
        }

        return back()->with('success', "Provider \"{$provider->user->name}\" approved.");
    }

    /**
     * Reject a provider application.
     * 🔒 Only `pending` or `under_review` → can be rejected.
     */
    public function reject(Request $request, Provider $provider)
    {
        if (! in_array($provider->status, ['pending', 'under_review'], true)) {
            return back()->with('error', 'Only pending or under-review applications can be rejected.');
        }

        $data = $request->validate([
            'rejection_reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $provider->update([
            'status'           => 'rejected',
            'rejection_reason' => $data['rejection_reason'],
            'reviewed_by'      => $request->user()->id,
            'approved_at'      => null,
        ]);

        $providerUser = $provider->user;

        // 🔔 In-app notification for the provider → status page
        Notification::send([
            'scope'          => 'user',
            'target_user_id' => $providerUser->id,
            'title'          => 'Application Rejected',
            'message'        => 'Your provider application was rejected. Please review the reason and resubmit.',
            'type'           => 'info',
            'href'           => 'new-applications/status',
            'user_id'        => Auth::id(),
        ]);

        // 📧 Email the provider with the reason
        try {
            Mail::to($providerUser->email)->send(
                new ApplicationRejectedMail($provider, $providerUser, $data['rejection_reason'])
            );
        } catch (\Exception $e) {
            Log::error('Failed to send rejection email: ' . $e->getMessage());
        }

        return back()->with('success', "Provider \"{$provider->user->name}\" rejected.");
    }

    public function update(Request $request, Provider $provider)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'under_review', 'approved', 'rejected'])],
        ]);

        $provider->update($data);

        return back()->with('success', 'Provider status updated.');
    }

    public function destroy(Provider $provider)
    {
        // Delete documents from disk first
        foreach ($provider->documents as $doc) {
            if ($doc->file_path) {
                Storage::disk('local')->delete($doc->file_path);
            }
            $doc->delete();
        }

        $name = $provider->user?->name ?? "Provider #{$provider->id}";
        $provider->delete();

        return redirect()
            ->route('provider-management.index')
            ->with('success', "Provider \"{$name}\" deleted.");
    }

    /**
     * Preview an uploaded document (streams from the private local disk).
     * Fixes the 404 on `provider-management.documents.preview`.
     */
    public function previewDocument(ProviderDocument $document)
    {
        // HR/Admin only — adjust to your permission system if needed
        abort_unless(
            Auth::user()?->hasAnyRole(['HR', 'Admin']),
            403,
            'You are not allowed to view this document.'
        );

        // Make sure the file actually exists on disk
        abort_unless(
            Storage::disk('local')->exists($document->file_path),
            404,
            'File not found on disk.'
        );

        // Stream the file to the browser with its real MIME type
        return response()->file(
            Storage::disk('local')->path($document->file_path),
            ['Content-Type' => $document->mime_type ?? 'application/octet-stream']
        );
    }

    /* ---------------- Transformers ---------------- */

    private function transformForList(Provider $p): array
    {
        return [
            'id'             => $p->id,
            'status'         => $p->status,
            'name'           => $p->user?->name,
            'email'          => $p->user?->email,
            'id_type'        => $p->id_type,
            'id_number'      => $p->id_number,
            'city'           => $p->city,
            'sub_city'       => $p->sub_city,
            'service'        => $p->service ? [
                'id'    => $p->service->id,
                'title' => $p->service->title,
            ] : null,
            'documents_count'=> $p->documents()->count(),
            'payment_ready'  => (bool) $p->primaryPaymentMethod,
            'submitted_at'   => $p->submitted_at?->toIso8601String(),
            'approved_at'    => $p->approved_at?->toIso8601String(),
            'created_at'     => $p->created_at?->toIso8601String(),
        ];
    }

    private function transformForShow(Provider $p): array
    {
        return [
            'id'          => $p->id,
            'status'      => $p->status,
            'rejection_reason' => $p->rejection_reason,
            'user'        => $p->user ? [
                'id'    => $p->user->id,
                'name'  => $p->user->name,
                'email' => $p->user->email,
            ] : null,

            // Identity
            'id_type'       => $p->id_type,
            'id_number'     => $p->id_number,
            'date_of_birth' => $p->date_of_birth?->toDateString(),
            'gender'        => $p->gender,
            'address_line'  => $p->address_line,
            'sub_city'      => $p->sub_city,
            'woreda'        => $p->woreda,
            'city'          => $p->city,

            // Service
            'service' => $p->service ? [
                'id'    => $p->service->id,
                'title' => $p->service->title,
                'slug'  => $p->service->slug,
            ] : null,
            'years_of_experience' => $p->years_of_experience,
            'bio'                 => $p->bio,
            'languages_spoken'    => $p->languages_spoken ?? [],
            'tools_available'     => (bool) $p->tools_available,
            'travel_ready'        => (bool) $p->travel_ready,

            // Area & hours
            'service_radius_km'        => $p->service_radius_km,
            'working_days'             => $p->working_days ?? [],
            'working_hours_start'      => $p->working_hours_start,
            'working_hours_end'        => $p->working_hours_end,
            'accepts_instant_bookings' => (bool) $p->accepts_instant_bookings,
            'max_jobs_per_day'         => $p->max_jobs_per_day,

            // Pricing
            'pricing_model'     => $p->pricing_model,
            'hourly_rate'       => $p->hourly_rate,
            'minimum_job_price' => $p->minimum_job_price,

            // Payment
            'payment_methods' => $p->paymentMethods->map(fn ($pm) => [
                'id'             => $pm->id,
                'method'         => $pm->method,
                'account_name'   => $pm->account_name,
                'account_number' => $pm->account_number,
                'bank_name'      => $pm->bank_name,
                'is_primary'     => (bool) $pm->is_primary,
            ])->values()->all(),

            // Documents
            'documents' => $p->documents->map(fn ($d) => [
                'id'            => $d->id,
                'type'          => $d->type,
                'original_name' => $d->original_name,
                'mime_type'     => $d->mime_type,
                'size'          => $d->size_bytes,
                'status'        => $d->status,
                'preview_url'   => route('provider-management.documents.preview', $d->id),
            ])->values()->all(),

            // Consents
            'consents' => [
                'terms'            => (bool) $p->accepted_terms_at,
                'privacy'          => (bool) $p->accepted_privacy_at,
                'guidelines'       => (bool) $p->accepted_guidelines_at,
                'commission'       => (bool) $p->accepted_commission_at,
                'wallet_threshold' => (bool) $p->accepted_wallet_threshold_at,
                'background_check' => (bool) $p->background_check_consent_at,
            ],

            // Timestamps
            'submitted_at' => $p->submitted_at?->toIso8601String(),
            'approved_at'  => $p->approved_at?->toIso8601String(),
            'created_at'   => $p->created_at?->toIso8601String(),
        ];
    }
}