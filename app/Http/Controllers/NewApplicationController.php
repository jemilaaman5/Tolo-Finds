<?php

namespace App\Http\Controllers;

use App\Models\Provider;
use App\Models\ProviderDocument;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class NewApplicationController extends Controller
{
    /**
     * Show the onboarding wizard (resumes at the last completed step).
     */
    public function index()
    {
        $user = Auth::user();

        $provider = Provider::firstOrCreate(
            ['user_id' => $user->id],
            ['status' => 'pending']
        );

        $provider->load(['documents', 'paymentMethods', 'primaryPaymentMethod']);

        return Inertia::render('NewApplications/Index', [
            'provider'   => $this->transformProvider($provider),
            'services'   => $this->getServicesGroupedByCategory(),
            'cities'     => $this->getEthiopianCities(),
            'subCities'  => $this->getAddisAbabaSubCities(),
            'resumeStep' => $this->computeResumeStep($provider),
            'status'     => $provider->status,
        ]);
    }

    /**
     * Save one step of the wizard.
     */
    public function saveStep(Request $request)
    {
        $user = Auth::user();
        $provider = Provider::where('user_id', $user->id)->firstOrFail();

        // Block edits ONLY when under review or already approved.
        // Rejected applications CAN be edited so the provider can fix and resubmit.
        abort_if(
            in_array($provider->status, ['under_review', 'approved'], true),
            403,
            'Your application is locked while under review or after approval.'
        );

        $step = (int) $request->input('step');
        $validated = $request->validate($this->rulesForStep($step));

        DB::transaction(function () use ($provider, $step, $validated) {
            match ($step) {
                1 => $this->saveStep1Account($provider, $validated),
                2 => $this->saveStep2Identity($provider, $validated),
                3 => $this->saveStep3Service($provider, $validated),
                4 => $this->saveStep4Area($provider, $validated),
                5 => $this->saveStep5Pricing($provider, $validated),
                6 => $this->saveStep6Payment($provider, $validated),
                7 => $this->saveStep7Consents($provider, $validated),
                default => throw new \InvalidArgumentException("Unknown step: {$step}"),
            };
        });

        // Auto-clear the previous rejection reason once the provider starts fixing things.
        if ($provider->status === 'rejected' && $provider->rejection_reason) {
            // We keep the reason visible in the UI, but if you want to clear it here, uncomment:
            // $provider->update(['status' => 'pending', 'rejection_reason' => null]);
        }

        return back()->with('success', "Step {$step} saved.");
    }

    /**
     * Upload a single document.
     */
    public function uploadDocument(Request $request)
    {
        $user = Auth::user();
        $provider = Provider::where('user_id', $user->id)->firstOrFail();

        abort_if(
            in_array($provider->status, ['under_review', 'approved'], true),
            403,
            'Your application is locked while under review or after approval.'
        );

        $validated = $request->validate([
            'type' => ['required', Rule::in([
                'id_front', 'id_back', 'selfie_with_id',
                'certification', 'portfolio_image',
                'police_clearance', 'trade_license',
                'insurance_proof', 'business_registry',
            ])],
            'file' => ['required', 'file', 'max:5120', 'mimes:jpg,jpeg,png,webp,pdf'],
        ]);

        $path = $request->file('file')->store("provider-documents/{$provider->id}", 'local');

        $singleSlot = in_array($validated['type'], ['id_front', 'id_back', 'selfie_with_id']);

        if ($singleSlot) {
            $existing = $provider->documents()->where('type', $validated['type'])->get();
            foreach ($existing as $doc) {
                Storage::disk('local')->delete($doc->file_path);
                $doc->delete();
            }
        }

        $document = $provider->documents()->create([
            'type'          => $validated['type'],
            'file_path'     => $path,
            'original_name' => $request->file('file')->getClientOriginalName(),
            'mime_type'     => $request->file('file')->getMimeType(),
            'size_bytes'    => $request->file('file')->getSize(),
            'status'        => 'pending',
        ]);

        return back()
            ->with('success', 'Document uploaded.')
            ->with('documentId', $document->id);
    }

    /**
     * Delete an uploaded document.
     */
    public function deleteDocument(ProviderDocument $document)
    {
        abort_unless($document->provider->user_id === Auth::id(), 403);
        abort_if(
            in_array($document->provider->status, ['under_review', 'approved'], true),
            403,
            'Cannot modify a locked application.'
        );

        Storage::disk('local')->delete($document->file_path);
        $document->delete();

        return back()->with('success', 'Document removed.');
    }

    /**
     * Submit the application for review.
     */
    public function submit(Request $request)
    {
        $user = Auth::user();
        $provider = Provider::where('user_id', $user->id)->firstOrFail();

        // Only block if already under review or approved.
        // Rejected providers ARE allowed to resubmit.
        abort_if(
            in_array($provider->status, ['under_review', 'approved'], true),
            403,
            'Your application has already been submitted.'
        );

        if (! $provider->isReadyForSubmission()) {
            return back()->withErrors([
                'submit' => 'Please complete all required sections before submitting.',
            ]);
        }

        $provider->update([
            'status'           => 'under_review',
            'submitted_at'     => now(),
            'rejection_reason' => null,   // clear the old reason on resubmit
            'approved_at'      => null,
            'reviewed_by'      => null,
        ]);

        return redirect()->route('new-applications.index')
            ->with('success', 'Your application has been submitted for review.');
    }

    /* ================================================================
       STEP HANDLERS
       ================================================================ */

    private function saveStep1Account(Provider $provider, array $data): void
    {
        if (! empty($data['full_name'])) {
            $provider->user->update(['name' => $data['full_name']]);
        }
    }

    private function saveStep2Identity(Provider $provider, array $data): void
    {
        $provider->update([
            'id_type'       => $data['id_type'],
            'id_number'     => $data['id_number'],
            'date_of_birth' => $data['date_of_birth'],
            'gender'        => $data['gender'] ?? null,
            'address_line'  => $data['address_line'],
            'sub_city'      => $data['sub_city'],
            'woreda'        => $data['woreda'],
            'city'          => $data['city'],
        ]);
    }

    private function saveStep3Service(Provider $provider, array $data): void
    {
        $provider->update([
            'service_id'          => $data['service_id'],
            'years_of_experience' => $data['years_of_experience'],
            'bio'                 => $data['bio'],
            'languages_spoken'    => $data['languages_spoken'] ?? [],
            'tools_available'     => (bool) ($data['tools_available'] ?? false),
            'travel_ready'        => (bool) ($data['travel_ready'] ?? false),
        ]);
    }

    private function saveStep4Area(Provider $provider, array $data): void
    {
        $provider->update([
            'service_radius_km'        => $data['service_radius_km'],
            'working_days'             => $data['working_days'] ?? [],
            'working_hours_start'      => $data['working_hours_start'],
            'working_hours_end'        => $data['working_hours_end'],
            'accepts_instant_bookings' => (bool) ($data['accepts_instant_bookings'] ?? true),
            'max_jobs_per_day'         => $data['max_jobs_per_day'] ?? 5,
        ]);
    }

    private function saveStep5Pricing(Provider $provider, array $data): void
    {
        $provider->update([
            'pricing_model'     => $data['pricing_model'],
            'hourly_rate'       => $data['pricing_model'] === 'hourly' ? $data['hourly_rate'] : null,
            'minimum_job_price' => $data['pricing_model'] === 'per-job' ? $data['minimum_job_price'] : null,
        ]);
    }

    private function saveStep6Payment(Provider $provider, array $data): void
    {
        $provider->paymentMethods()->update(['is_primary' => false]);

        $provider->paymentMethods()->create([
            'method'         => $data['payment_method'],
            'account_name'   => $data['payment_account_name'],
            'account_number' => $data['payment_account_number'],
            'bank_name'      => $data['bank_name'] ?? null,
            'tin_number'     => $data['tin_number'] ?? null,
            'is_primary'     => true,
        ]);
    }

    private function saveStep7Consents(Provider $provider, array $data): void
    {
        $now = now();
        $provider->update([
            'accepted_terms_at'            => $now,
            'accepted_privacy_at'          => $now,
            'accepted_guidelines_at'       => $now,
            'accepted_commission_at'       => $now,
            'accepted_wallet_threshold_at' => $now,
            'background_check_consent_at'  => $now,
        ]);
    }

    /* ================================================================
       VALIDATION RULES PER STEP
       ================================================================ */

    private function rulesForStep(int $step): array
    {
        return match ($step) {
            1 => ['full_name' => ['required', 'string', 'min:2', 'max:120']],
            2 => [
                'id_type'       => ['required', Rule::in(['kebele', 'passport', 'drivers_license', 'residence_permit'])],
                'id_number'     => ['required', 'string', 'max:50'],
                'date_of_birth' => ['required', 'date', 'before:-18 years'],
                'gender'        => ['nullable', Rule::in(['male', 'female', 'prefer_not_to_say'])],
                'address_line'  => ['required', 'string', 'max:200'],
                'sub_city'      => ['required', 'string', 'max:100'],
                'woreda'        => ['required', 'string', 'max:100'],
                'city'          => ['required', 'string', 'max:100'],
            ],
            3 => [
                'service_id'          => ['required', 'exists:services,id'],
                'years_of_experience' => ['required', Rule::in(['less1', '1-2', '3-5', '5-10', '10+'])],
                'bio'                 => ['required', 'string', 'min:30', 'max:1000'],
                'languages_spoken'    => ['required', 'array', 'min:1'],
                'languages_spoken.*'  => ['string', 'max:50'],
                'tools_available'     => ['boolean'],
                'travel_ready'        => ['boolean'],
            ],
            4 => [
                'service_radius_km'        => ['required', 'integer', 'min:1', 'max:100'],
                'working_days'             => ['required', 'array', 'min:1'],
                'working_days.*'           => ['string', Rule::in(['mon','tue','wed','thu','fri','sat','sun'])],
                'working_hours_start'      => ['required', 'date_format:H:i'],
                'working_hours_end'        => ['required', 'date_format:H:i', 'after:working_hours_start'],
                'accepts_instant_bookings' => ['boolean'],
                'max_jobs_per_day'         => ['nullable', 'integer', 'min:1', 'max:20'],
            ],
            5 => [
                'pricing_model'     => ['required', Rule::in(['hourly', 'per-job', 'quote'])],
                'hourly_rate'       => ['required_if:pricing_model,hourly', 'nullable', 'integer', 'min:50', 'max:5000'],
                'minimum_job_price' => ['required_if:pricing_model,per-job', 'nullable', 'integer', 'min:100', 'max:100000'],
            ],
            6 => [
                'payment_method'         => ['required', Rule::in(['telebirr', 'cbebirr', 'mpesa', 'bank'])],
                'payment_account_name'   => ['required', 'string', 'max:200'],
                'payment_account_number' => ['required', 'string', 'max:100'],
                'bank_name'              => ['required_if:payment_method,bank', 'nullable', 'string', 'max:200'],
                'tin_number'             => ['nullable', 'string', 'max:50'],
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

    /* ================================================================
       HELPERS
       ================================================================ */

    private function computeResumeStep(Provider $provider): int
    {
        if (empty($provider->id_type))          return 2;
        if (empty($provider->service_id))       return 3;
        if (empty($provider->sub_city))         return 4;
        if (empty($provider->pricing_model))    return 5;
        if (! $provider->primaryPaymentMethod)  return 6;
        if (! $provider->accepted_terms_at)     return 7;
        return 7;
    }

    private function transformProvider(Provider $provider): array
    {
        return [
            'id'                 => $provider->id,
            'status'             => $provider->status,
            'rejection_reason'   => $provider->rejection_reason,   // 👈 surfaced to UI
            'submitted_at'       => $provider->submitted_at?->toIso8601String(),
            'approved_at'        => $provider->approved_at?->toIso8601String(),

            'id_type'            => $provider->id_type,
            'id_number'          => $provider->id_number,
            'date_of_birth'      => $provider->date_of_birth?->toDateString(),
            'gender'             => $provider->gender,
            'address_line'       => $provider->address_line,
            'sub_city'           => $provider->sub_city,
            'woreda'             => $provider->woreda,
            'city'               => $provider->city,

            'service_id'         => $provider->service_id,
            'years_of_experience'=> $provider->years_of_experience,
            'bio'                => $provider->bio,
            'languages_spoken'   => $provider->languages_spoken ?? [],
            'tools_available'    => (bool) $provider->tools_available,
            'travel_ready'       => (bool) $provider->travel_ready,

            'pricing_model'      => $provider->pricing_model,
            'hourly_rate'        => $provider->hourly_rate,
            'minimum_job_price'  => $provider->minimum_job_price,

            'service_radius_km'        => $provider->service_radius_km,
            'working_days'             => $provider->working_days ?? [],
            'working_hours_start'      => $provider->working_hours_start,
            'working_hours_end'        => $provider->working_hours_end,
            'accepts_instant_bookings' => (bool) $provider->accepts_instant_bookings,
            'max_jobs_per_day'         => $provider->max_jobs_per_day,

            'documents' => $provider->documents->map(fn ($d) => [
                'id'            => $d->id,
                'type'          => $d->type,
                'original_name' => $d->original_name,
                'status'        => $d->status,
                'size'          => $d->size_bytes,
            ])->values()->all(),

            'payment_method' => $provider->primaryPaymentMethod ? [
                'method'         => $provider->primaryPaymentMethod->method,
                'account_name'   => $provider->primaryPaymentMethod->account_name,
                'account_number' => $provider->primaryPaymentMethod->account_number,
                'bank_name'      => $provider->primaryPaymentMethod->bank_name,
            ] : null,

            'consents' => [
                'terms'            => (bool) $provider->accepted_terms_at,
                'privacy'          => (bool) $provider->accepted_privacy_at,
                'guidelines'       => (bool) $provider->accepted_guidelines_at,
                'commission'       => (bool) $provider->accepted_commission_at,
                'wallet_threshold' => (bool) $provider->accepted_wallet_threshold_at,
                'background_check' => (bool) $provider->background_check_consent_at,
            ],
        ];
    }

    private function getServicesGroupedByCategory(): array
    {
        return ServiceCategory::with(['services' => function ($q) {
                $q->where('status', true)->orderBy('sort_order')->orderBy('title');
            }])
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn ($cat) => [
                'id'       => $cat->id,
                'name'     => $cat->name,
                'slug'     => $cat->slug,
                'services' => $cat->services->map(fn ($s) => [
                    'id'         => $s->id,
                    'title'      => $s->title,
                    'slug'       => $s->slug,
                    'price'      => $s->price,
                    'price_type' => $s->price_type,
                ])->values()->all(),
            ])
            ->values()
            ->all();
    }

    private function getEthiopianCities(): array
    {
        return ['Addis Ababa', 'Adama', 'Bahir Dar', 'Dire Dawa', 'Gondar', 'Hawassa', 'Jimma', 'Mekelle'];
    }

    private function getAddisAbabaSubCities(): array
    {
        return [
            'Addis Ketema', 'Akaky Kaliti', 'Arada', 'Bole', 'Gullele',
            'Kirkos', 'Kolfe Keranio', 'Lideta', 'Nifas Silk-Lafto',
            'Yeka', 'Lemi Kura',
        ];
    }
}