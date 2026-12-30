<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\ProviderDocument;
use App\Models\ProviderProfile;
use App\Models\ServiceCategory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class NewApplicationController extends Controller
{
    /* ════════════════════════════════════════════════
     |  PUBLIC — PROVIDER SIDE
     * ════════════════════════════════════════════════ */

    public function index()
    {
        /** @var User $user */
        $user = Auth::user();

        $profile = $user->providerProfile;

        if ($profile && in_array($profile->kyc_status, ['under_review', 'approved'], true)) {
            return redirect()
                ->route('new-applications.status')
                ->with('info', 'You have already submitted an application.');
        }

        if (! $profile) {
            $profile = ProviderProfile::create([
                'user_id'             => $user->id,
                'slug'                => 'prov_' . $user->id,
                'username'            => 'prov_' . $user->id,
                'kyc_status'          => 'pending',
                'company_type'        => 'self_employed',
                'working_hours_start' => '08:00',
                'working_hours_end'   => '18:00',
                'working_days'        => ['monday','tuesday','wednesday','thursday','friday'],
                'service_radius_km'   => 15,
            ]);
        }

        $profile->refresh();
        $user->load(['providerDocuments']);

        return Inertia::render('NewApplications/Index', [
            'user'       => $this->transformUser($user),
            'profile'    => $this->transformProfile($profile),
            'services'   => $this->getServicesGroupedByCategory(),
            'locations'  => $this->getEthiopianLocations(),
            'authUser'   => [
                'id'    => $user->id,
                'name'  => $user->display_name,
                'email' => $user->email,
            ],
            'resumeStep' => $this->computeResumeStep($user, $profile),
            'status'     => $profile->kyc_status ?? 'pending',
        ]);
    }

    public function status()
    {
        /** @var User $user */
        $user = Auth::user();
        $profile = $user->providerProfile;

        return Inertia::render('NewApplications/Status', [
            'profile' => $profile ? $this->transformProfile($profile) : null,
        ]);
    }

    /* ════════════════════════════════════════════════
     |  SAVE STEP
     * ════════════════════════════════════════════════ */

    public function saveStep(Request $request)
    {
        /** @var User $user */
        $user = Auth::user();
        $profile = $user->providerProfile;
        abort_unless($profile, 404, 'No provider profile found.');

        abort_if(
            in_array($profile->kyc_status, ['under_review', 'approved'], true),
            403,
            'Your application is locked while under review or after approval.'
        );

        $step = (int) $request->input('step');
        $validated = $request->validate($this->rulesForStep($step));

        DB::transaction(function () use ($user, $profile, $step, $validated) {
            match ($step) {
                1 => $this->saveStep1Account($user, $validated),
                2 => $this->saveStep2Identity($user, $validated),
                3 => $this->saveStep3Service($profile, $validated),
                4 => $this->saveStep4Area($profile, $validated),
                5 => $this->saveStep5Pricing($profile, $validated),
                6 => $this->saveStep6Payment($user, $validated),
                7 => $this->saveStep7Consents($profile, $validated),
                default => throw new \InvalidArgumentException("Unknown step: {$step}"),
            };
        });

        return back()->with('success', "Step {$step} saved.");
    }

    /* ════════════════════════════════════════════════
     |  DOCUMENT UPLOAD / DELETE  ← FIXED HERE
     * ════════════════════════════════════════════════ */

    public function uploadDocument(Request $request)
    {
        /** @var User $user */
        $user = Auth::user();
        $profile = $user->providerProfile;
        abort_unless($profile, 404);

        abort_if(
            in_array($profile->kyc_status, ['under_review', 'approved'], true),
            403,
            'Your application is locked.'
        );

        $validated = $request->validate([
            'type' => ['required', Rule::in([
                'national_id_front',
                'national_id_back',
                'passport',
                'business_license',
                'professional_certificate',
                'insurance_certificate',
                'supporting_document',
            ])],
            'file' => ['required', 'file', 'max:5120', 'mimes:jpg,jpeg,png,webp,pdf'],
        ]);

        $file = $request->file('file');
        $path = $file->store("images/providers/documents/{$user->id}", 'public');

        // Single-slot docs replace any existing
        $singleSlot = in_array($validated['type'], [
            'national_id_front', 'national_id_back', 'passport',
        ], true);

        if ($singleSlot) {
            $existing = ProviderDocument::where('user_id', $user->id)
                ->where('type', $validated['type'])
                ->get();
            foreach ($existing as $doc) {
                Storage::disk('public')->delete($doc->file_path);
                $doc->delete();
            }
        }

        // ✅ ONLY insert the columns that actually exist in the DB.
        $document = ProviderDocument::create([
            'user_id'   => $user->id,
            'type'      => $validated['type'],
            'file_path' => $path,
        ]);

        return back()
            ->with('success', 'Document uploaded.')
            ->with('documentId', $document->id);
    }

    public function deleteDocument(ProviderDocument $document)
    {
        abort_unless($document->user_id === Auth::id(), 403);

        $profile = Auth::user()->providerProfile;
        abort_if(
            $profile && in_array($profile->kyc_status, ['under_review', 'approved'], true),
            403,
            'Cannot modify a locked application.'
        );

        Storage::disk('public')->delete($document->file_path);
        $document->delete();

        return back()->with('success', 'Document removed.');
    }

    /* ════════════════════════════════════════════════
     |  SUBMIT
     * ════════════════════════════════════════════════ */

    public function submit(Request $request)
    {
        /** @var User $user */
        $user = Auth::user();
        $profile = $user->providerProfile;
        abort_unless($profile, 404);

        abort_if(
            in_array($profile->kyc_status, ['under_review', 'approved'], true),
            403,
            'Your application has already been submitted.'
        );

        if (! $this->isReadyForSubmission($user, $profile)) {
            return back()->withErrors([
                'submit' => 'Please complete all required sections and upload both ID documents.',
            ]);
        }

        $profile->update([
            'kyc_status'           => 'under_review',
            'kyc_rejection_reason' => null,
            'verified_at'          => null,
            'verified_by'          => null,
        ]);

        try {
            Notification::send([
                'scope'       => 'role',
                'target_role' => 'HR',
                'title'       => 'New Provider Application',
                'message'     => "{$user->display_name} submitted a provider application for review.",
                'type'        => 'info',
                'href'        => "provider-management/{$user->id}",
                'user_id'     => null,
            ]);
        } catch (\Throwable $e) {
            Log::warning('HR notification failed', ['error' => $e->getMessage()]);
        }

        try {
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $user->id,
                'title'          => 'Application Submitted',
                'message'        => "Your provider application has been submitted. We'll review it within 24–48 hours.",
                'type'           => 'info',
                'href'           => 'new-applications/status',
                'user_id'        => null,
            ]);
        } catch (\Throwable $e) {
            Log::warning('Provider notification failed', ['error' => $e->getMessage()]);
        }

        return redirect()->route('new-applications.status')
            ->with('success', 'Your application has been submitted for review.');
    }

    /* ════════════════════════════════════════════════
     |  HR / ADMIN
     * ════════════════════════════════════════════════ */

    public function approve(Request $request, ProviderProfile $profile)
    {
        abort_unless(
            $profile->kyc_status === 'under_review',
            422,
            'Only applications under review can be approved.'
        );

        $profile->update([
            'kyc_status'           => 'approved',
            'verified_at'          => now(),
            'verified_by'          => Auth::id(),
            'kyc_rejection_reason' => null,
        ]);

        $providerUser = $profile->user;

        // ✅ No document status update — that column doesn't exist.

        try {
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $providerUser->id,
                'title'          => 'Application Approved 🎉',
                'message'        => 'Your provider application has been approved. You can now receive bookings!',
                'type'           => 'success',
                'href'           => 'new-applications/status',
                'user_id'        => Auth::id(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('Approval notification failed', ['error' => $e->getMessage()]);
        }

        return back()->with('success', 'Application approved and provider notified.');
    }

    public function reject(Request $request, ProviderProfile $profile)
    {
        $data = $request->validate([
            'rejection_reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        abort_unless(
            in_array($profile->kyc_status, ['pending', 'under_review'], true),
            422,
            'Only pending or under-review applications can be rejected.'
        );

        $profile->update([
            'kyc_status'           => 'rejected',
            'kyc_rejection_reason' => $data['rejection_reason'],
            'verified_by'          => Auth::id(),
            'verified_at'          => null,
        ]);

        $providerUser = $profile->user;

        try {
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $providerUser->id,
                'title'          => 'Application Rejected',
                'message'        => 'Your provider application was rejected. Please review the reason and resubmit.',
                'type'           => 'warning',
                'href'           => 'new-applications/status',
                'user_id'        => Auth::id(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('Rejection notification failed', ['error' => $e->getMessage()]);
        }

        return back()->with('success', 'Application rejected and provider notified.');
    }

    /* ════════════════════════════════════════════════
     |  STEP HANDLERS
     * ════════════════════════════════════════════════ */

    private function saveStep1Account(User $user, array $data): void
    {
        $user->update([
            'full_name' => $data['full_name'],
            'phone'     => $data['phone'] ?? $user->phone,
        ]);
    }

    private function saveStep2Identity(User $user, array $data): void
    {
        $user->update([
            'fayda_number'   => $data['fayda_number'],
            'address'        => $data['address'],
            'address_region' => $data['address_region'],
            'address_city'   => $data['address_city'],
            'address_woreda' => $data['address_woreda'],
            'address_kebele' => $data['address_kebele'] ?? null,
        ]);
    }

    private function saveStep3Service(ProviderProfile $profile, array $data): void
    {
        $profile->update([
            'service_item_ids' => $data['service_item_ids'],
            'years_experience' => $this->yearsToInt($data['years_of_experience']),
            'bio'              => $data['bio'],
            'service_location' => $data['service_location'] ?? $profile->user?->address,
            'company_type'     => $data['company_type'] ?? 'self_employed',
            'company_name'     => $data['company_name'] ?? null,
        ]);
    }

    private function saveStep4Area(ProviderProfile $profile, array $data): void
    {
        $profile->update([
            'service_radius_km'   => $data['service_radius_km'],
            'working_days'        => $data['working_days'],
            'working_hours_start' => $data['working_hours_start'],
            'working_hours_end'   => $data['working_hours_end'],
        ]);
    }

    private function saveStep5Pricing(ProviderProfile $profile, array $data): void
    {
        $profile->update([
            'service_pricing' => $data['service_pricing'],
        ]);
    }

    private function saveStep6Payment(User $user, array $data): void
    {
        $user->update([
            'phone' => $data['phone'],
        ]);
    }

    private function saveStep7Consents(ProviderProfile $profile, array $data): void
    {
        // No-op — consents are only validated, not stored.
    }

    /* ════════════════════════════════════════════════
     |  VALIDATION PER STEP
     * ════════════════════════════════════════════════ */

    private function rulesForStep(int $step): array
    {
        return match ($step) {
            1 => [
                'full_name' => ['required', 'string', 'min:2', 'max:120'],
                'phone'     => ['nullable', 'string', 'max:20'],
            ],
            2 => [
                'fayda_number'   => ['required', 'string', 'max:50'],
                'address'        => ['required', 'string', 'max:200'],
                'address_region' => ['required', 'string', 'max:100'],
                'address_city'   => ['required', 'string', 'max:100'],
                'address_woreda' => ['required', 'string', 'max:100'],
                'address_kebele' => ['nullable', 'string', 'max:100'],
            ],
            3 => [
                'service_item_ids'    => ['required', 'array', 'min:1'],
                'service_item_ids.*'  => ['string', 'max:100'],
                'years_of_experience' => ['required', Rule::in(['less1', '1-2', '3-5', '5-10', '10+'])],
                'bio'                 => ['required', 'string', 'min:30', 'max:2000'],
                'service_location'    => ['nullable', 'string', 'max:255'],
                'company_type'        => ['nullable', Rule::in(['self_employed', 'organization'])],
                'company_name'        => ['nullable', 'string', 'max:200'],
            ],
            4 => [
                'service_radius_km'   => ['required', 'integer', 'min:1', 'max:200'],
                'working_days'        => ['required', 'array', 'min:1'],
                'working_days.*'      => ['string', Rule::in(['monday','tuesday','wednesday','thursday','friday','saturday','sunday'])],
                'working_hours_start' => ['required', 'date_format:H:i'],
                'working_hours_end'   => ['required', 'date_format:H:i', 'after:working_hours_start'],
            ],
            5 => [
                'service_pricing'                   => ['required', 'array', 'min:1'],
                'service_pricing.*.service_item_id' => ['required', 'string', 'max:100'],
                'service_pricing.*.price_etb'       => ['required', 'numeric', 'min:1', 'max:1000000'],
            ],
            6 => [
                'phone' => ['required', 'string', 'min:9', 'max:20'],
            ],
            7 => [
                'accept_terms'             => ['accepted'],
                'accept_privacy'           => ['accepted'],
                'accept_guidelines'        => ['accepted'],
                'accept_commission'        => ['accepted'],
                'accept_wallet_threshold'  => ['accepted'],
                'background_check_consent' => ['accepted'],
            ],
            default => [],
        };
    }

    /* ════════════════════════════════════════════════
     |  TRANSFORMERS
     * ════════════════════════════════════════════════ */

    private function transformUser(User $u): array
    {
        return [
            'id'             => $u->id,
            'display_name'   => $u->display_name,
            'email'          => $u->email,
            'phone'          => $u->phone,
            'fayda_number'   => $u->fayda_number,
            'address'        => $u->address,
            'address_region' => $u->address_region,
            'address_city'   => $u->address_city,
            'address_woreda' => $u->address_woreda,
            'address_kebele' => $u->address_kebele,
        ];
    }

    private function transformProfile(ProviderProfile $p): array
    {
        return [
            'id'                   => $p->id,
            'slug'                 => $p->slug,
            'username'             => $p->username,
            'kyc_status'           => $p->kyc_status ?? 'pending',
            'kyc_rejection_reason' => $p->kyc_rejection_reason,
            'verified_at'          => $p->verified_at?->toIso8601String(),
            'is_verified_badge'    => (bool) $p->is_verified_badge,

            'bio'              => $p->bio,
            'years_experience' => $p->years_experience,
            'service_location' => $p->service_location,
            'company_type'     => $p->company_type ?? 'self_employed',
            'company_name'     => $p->company_name,
            'service_item_ids' => $p->normalizedServiceItemIds(),
            'service_pricing'  => $p->normalizedServicePricing(),

            'service_radius_km'   => (float) ($p->service_radius_km ?? 15),
            'working_days'        => $p->normalizedWorkingDays(),
            'working_hours_start' => $p->working_hours_start ?? '08:00',
            'working_hours_end'   => $p->working_hours_end ?? '18:00',

            'documents' => $p->documents()->get()->map(fn (ProviderDocument $d) => [
                'id'            => $d->id,
                'type'          => $d->type,
                'original_name' => $d->original_name,   // accessor
                'status'        => $d->status,          // accessor → 'pending'
                'size'          => 0,
                'size_human'    => $d->size_human,      // accessor
            ])->values()->all(),
        ];
    }

    private function computeResumeStep(User $user, ProviderProfile $profile): int
    {
        if (empty($user->full_name))                              return 1;
        if (empty($user->fayda_number) || empty($user->address))  return 2;
        if (empty($profile->service_item_ids) || empty($profile->bio)) return 3;
        if (empty($profile->working_days))                        return 4;
        if (empty($profile->service_pricing))                     return 5;
        if (empty($user->phone))                                  return 6;
        return 7;
    }

    private function isReadyForSubmission(User $user, ProviderProfile $profile): bool
    {
        $required = ['national_id_front', 'national_id_back'];
        $have = ProviderDocument::where('user_id', $user->id)
            ->whereIn('type', $required)
            ->pluck('type')
            ->unique()
            ->all();

        return empty(array_diff($required, $have))
            && ! empty($user->fayda_number)
            && ! empty($profile->service_item_ids)
            && ! empty($profile->service_pricing)
            && ! empty($profile->bio)
            && ! empty($profile->working_days);
    }

    private function yearsToInt(string $band): int
    {
        return match ($band) {
            'less1' => 0,
            '1-2'   => 2,
            '3-5'   => 4,
            '5-10'  => 7,
            '10+'   => 12,
            default => 0,
        };
    }

    private function getServicesGroupedByCategory(): array
    {
        return ServiceCategory::query()
            ->visible()
            ->root()
            ->ordered()
            ->with(['children' => fn ($q) => $q->visible()->ordered()])
            ->get()
            ->map(fn ($c) => [
                'id'       => $c->id,
                'name'     => $c->name,
                'slug'     => $c->slug,
                'services' => $c->children->map(fn ($s) => [
                    'id'    => $s->id,
                    'title' => $s->name,
                    'slug'  => $s->slug,
                    'price' => null,
                ])->values()->all(),
            ])
            ->values()
            ->all();
    }

    private function getEthiopianLocations(): array
    {
        return [
            'Addis Ababa' => [
                'Addis Ketema', 'Akaky Kaliti', 'Arada', 'Bole', 'Gullele',
                'Kirkos', 'Kolfe Keranio', 'Lideta', 'Nifas Silk-Lafto',
                'Yeka', 'Lemi Kura',
            ],
            'Adama'      => ['Adaama', 'Bole', 'Dembel', 'Franko', 'Wonji'],
            'Bahir Dar'  => ['Belay Zeleke', 'Fasilo', 'Gish Abay', 'Tana', 'Zenzelima'],
            'Dire Dawa'  => ['Ashewa', 'Biyo Awale', 'Debech', 'Ganda Gara', 'Legehare'],
            'Gondar'     => ['Arada', 'Fasil', 'Janamora', 'Maraki', 'Samuna Ber'],
            'Hawassa'    => ['Addis Ketema', 'Bahile Adarash', 'Hayk Dar', 'Mehal Ketema', 'Tabor'],
            'Jimma'      => ['Bishishe', 'Bosa Addis', 'Hermata', 'Mendera', 'Sokoru'],
            'Mekelle'    => ['Adi Haqi', 'Ayder', 'Hadnet', 'Hawelti', 'Kedamay Weyane'],
        ];
    }
}