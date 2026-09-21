<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ClientOnboardingController extends Controller
{
    /**
     * Show the corporate onboarding form.
     * - If approved → status-only panel
     * - If pending  → status-only panel
     * - If rejected → status panel + "Edit & Resubmit" mode
     * - If none     → fresh form
     */
    public function index(Request $request)
    {
        $client = CorporateClient::where('user_id', Auth::id())->first();

        // Allow the UI to open in form mode when the user clicks "Edit & Resubmit"
        $forceForm = (bool) $request->query('resubmit');

        return Inertia::render('ClientOnboarding/Register', [
            'client' => $client ? $client->toSelfArray() : null,
            'forceForm' => $forceForm,
            'user' => [
                'id'    => Auth::id(),
                'name'  => Auth::user()->name,
                'email' => Auth::user()->email,
            ],
        ]);
    }

    /**
     * Store or update a corporate client application.
     * Allowed when:
     *   - No record exists (first submission)
     *   - Record exists and status = rejected (resubmission)
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        $existing = CorporateClient::where('user_id', $user->id)->first();

        // Block if approved or pending
        if ($existing && $existing->status === 'approved') {
            return redirect()
                ->route('client-onboarding.index')
                ->with('error', 'Your corporate account is already approved.');
        }
        if ($existing && $existing->status === 'pending') {
            return redirect()
                ->route('client-onboarding.index')
                ->with('error', 'Your application is pending review.');
        }

        // ---------- Validation ----------
        $validated = $request->validate([
            'company_name'        => ['required', 'string', 'max:200'],
            'legal_name'          => ['nullable', 'string', 'max:200'],
            'tin_number'          => ['required', 'string', 'max:50'],
            'business_license_no' => ['nullable', 'string', 'max:50'],
            'industry'            => ['nullable', 'string', 'max:100'],
            'company_size'        => ['nullable', 'string', 'max:50'],
            'established_year'    => ['nullable', 'integer', 'min:1800', 'max:' . date('Y')],
            'website'             => ['nullable', 'url', 'max:255'],

            'contact_name'        => ['required', 'string', 'max:150'],
            'contact_title'       => ['nullable', 'string', 'max:100'],
            'contact_email'       => ['required', 'email', 'max:150'],
            'contact_phone'       => ['required', 'string', 'max:30'],
            'contact_alt_phone'   => ['nullable', 'string', 'max:30'],

            'address_line'        => ['required', 'string', 'max:255'],
            'city'                => ['required', 'string', 'max:100'],
            'sub_city'            => ['nullable', 'string', 'max:100'],
            'woreda'              => ['nullable', 'string', 'max:100'],
            'country'             => ['required', 'string', 'max:100'],

            'billing_email'       => ['nullable', 'email', 'max:150'],
            'billing_phone'       => ['nullable', 'string', 'max:30'],
            'billing_address'     => ['nullable', 'string', 'max:255'],
            'preferred_payment'   => ['nullable', Rule::in(['bank_transfer', 'cheque', 'cash', 'credit'])],
            'bank_name'           => ['nullable', 'string', 'max:150'],
            'bank_account_name'   => ['nullable', 'string', 'max:150'],
            'bank_account_number' => ['nullable', 'string', 'max:50'],

            'license_document'    => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'tin_document'        => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'logo'                => ['nullable', 'file', 'mimes:jpg,jpeg,png,svg,webp', 'max:2048'],
        ]);

        DB::beginTransaction();
        try {
            // Handle uploads
            foreach (['license_document', 'tin_document', 'logo'] as $field) {
                if ($request->hasFile($field)) {
                    $validated[$field] = $request->file($field)->store('corporate-docs', 'public');
                }
            }

            // Resubmission resets review state
            $validated['user_id']           = $user->id;
            $validated['status']            = 'pending';
            $validated['submitted_at']      = now();
            $validated['rejection_reason']  = null;
            $validated['reviewed_by']       = null;
            $validated['approved_at']       = null;
            $validated['rejected_at']       = null;

            if ($existing) {
                $existing->update($validated);
                $client = $existing;
            } else {
                $client = CorporateClient::create($validated);
            }

            DB::commit();

            return redirect()
                ->route('client-onboarding.index')
                ->with('success', $existing
                    ? 'Application resubmitted. Our team will review it shortly.'
                    : 'Application submitted. Our team will review it shortly.');
        } catch (\Throwable $e) {
            DB::rollBack();
            return back()->withErrors([
                'error' => 'Failed to submit application: ' . $e->getMessage(),
            ]);
        }
    }
}