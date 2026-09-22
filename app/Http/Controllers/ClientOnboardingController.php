<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ClientOnboardingController extends Controller
{
    public function index(Request $request)
    {
        $client = CorporateClient::where('user_id', Auth::id())->first();
        $forceForm = (bool) $request->query('resubmit');

        return Inertia::render('ClientOnboarding/Register', [
            'client'    => $client ? $client->toSelfArray() : null,
            'forceForm' => $forceForm,
            'user'      => [
                'id'    => Auth::id(),
                'name'  => Auth::user()->name,
                'email' => Auth::user()->email,
            ],
        ]);
    }

    /**
     * Save partial progress (called when the user clicks "Next").
     * Safe against NOT NULL columns: only sends fields that are set.
     */
    public function saveStep(Request $request)
    {
        $user = Auth::user();
        $existing = CorporateClient::where('user_id', $user->id)->first();

        // Block edits after final submission
        if ($existing && $existing->status === 'approved') {
            return response()->json(['ok' => false, 'error' => 'Already approved.'], 403);
        }
        if ($existing && $existing->status === 'pending' && $existing->submitted_at) {
            return response()->json(['ok' => false, 'error' => 'Application under review.'], 403);
        }

        // Loose validation — nullable everywhere
        $data = $request->validate([
            'company_name'        => ['nullable', 'string', 'max:255'],
            'legal_name'          => ['nullable', 'string', 'max:255'],
            'tin_number'          => ['nullable', 'string', 'max:255'],
            'business_license_no' => ['nullable', 'string', 'max:255'],
            'industry'            => ['nullable', 'string', 'max:255'],
            'company_size'        => ['nullable', Rule::in(['micro','small','medium','large','enterprise'])],
            'established_year'    => ['nullable', 'integer', 'min:1800', 'max:' . date('Y')],
            'website'             => ['nullable', 'string', 'max:255'],

            'contact_name'        => ['nullable', 'string', 'max:255'],
            'contact_title'       => ['nullable', 'string', 'max:255'],
            'contact_email'       => ['nullable', 'string', 'max:255'],
            'contact_phone'       => ['nullable', 'string', 'max:255'],
            'contact_alt_phone'   => ['nullable', 'string', 'max:255'],

            'address_line'        => ['nullable', 'string', 'max:255'],
            'city'                => ['nullable', 'string', 'max:255'],
            'sub_city'            => ['nullable', 'string', 'max:255'],
            'woreda'              => ['nullable', 'string', 'max:255'],
            'country'             => ['nullable', 'string', 'max:255'],

            'billing_email'       => ['nullable', 'string', 'max:255'],
            'billing_phone'       => ['nullable', 'string', 'max:255'],
            'billing_address'     => ['nullable', 'string'],
            'preferred_payment'   => ['nullable', Rule::in(['bank_transfer','telebirr','cbebirr','cheque','invoice'])],
            'bank_name'           => ['nullable', 'string', 'max:255'],
            'bank_account_name'   => ['nullable', 'string', 'max:255'],
            'bank_account_number' => ['nullable', 'string', 'max:255'],
        ]);

        // Drop empty strings so we never overwrite existing values with ''
        $data = array_filter($data, fn ($v) => $v !== null && $v !== '');

        if (empty($data) && ! $existing) {
            return response()->json(['ok' => true, 'skipped' => true]);
        }

        try {
            if ($existing) {
                $existing->update($data);
                $client = $existing;
            } else {
                // Only create if we have enough to satisfy NOT NULL columns.
                $required = ['company_name', 'contact_name', 'contact_email', 'contact_phone'];

                $missing = array_filter($required, fn ($k) => empty($data[$k]));

                if (! empty($missing)) {
                    return response()->json([
                        'ok'      => true,
                        'skipped' => true,
                        'missing' => array_values($missing),
                    ]);
                }

                // Merge defaults for the ENUM columns if not provided
                $data['user_id']           = $user->id;
                $data['status']            = 'pending';
                $data['company_size']      = $data['company_size'] ?? 'small';
                $data['preferred_payment'] = $data['preferred_payment'] ?? 'bank_transfer';
                $data['country']           = $data['country'] ?? 'Ethiopia';

                $client = CorporateClient::create($data);
            }

            return response()->json([
                'ok'        => true,
                'saved_at'  => now()->toIso8601String(),
                'client_id' => $client->id,
            ]);
        } catch (\Throwable $e) {
            Log::error('ClientOnboarding saveStep failed', [
                'message' => $e->getMessage(),
                'data'    => $data,
            ]);
            return response()->json([
                'ok'    => false,
                'error' => 'Save failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $existing = CorporateClient::where('user_id', $user->id)->first();

        if ($existing && $existing->status === 'approved') {
            return redirect()->route('client-onboarding.index')
                ->with('error', 'Your corporate account is already approved.');
        }
        if ($existing && $existing->status === 'pending' && $existing->submitted_at) {
            return redirect()->route('client-onboarding.index')
                ->with('error', 'Your application is pending review.');
        }

        $validated = $request->validate([
            'company_name'        => ['required', 'string', 'min:2', 'max:255'],
            'legal_name'          => ['nullable', 'string', 'max:255'],
            'tin_number'          => ['required', 'string', 'max:255'],
            'business_license_no' => ['nullable', 'string', 'max:255'],
            'industry'            => ['nullable', 'string', 'max:255'],
            'company_size'        => ['nullable', Rule::in(['micro','small','medium','large','enterprise'])],
            'established_year'    => ['nullable', 'integer', 'min:1800', 'max:' . date('Y')],
            'website'             => ['nullable', 'url', 'max:255'],

            'contact_name'        => ['required', 'string', 'max:255'],
            'contact_title'       => ['nullable', 'string', 'max:255'],
            'contact_email'       => ['required', 'email', 'max:255'],
            'contact_phone'       => ['required', 'string', 'max:255'],
            'contact_alt_phone'   => ['nullable', 'string', 'max:255'],

            'address_line'        => ['required', 'string', 'max:255'],
            'city'                => ['required', 'string', 'max:255'],
            'sub_city'            => ['nullable', 'string', 'max:255'],
            'woreda'              => ['nullable', 'string', 'max:255'],
            'country'             => ['required', 'string', 'max:255'],

            'billing_email'       => ['nullable', 'email', 'max:255'],
            'billing_phone'       => ['nullable', 'string', 'max:255'],
            'billing_address'     => ['nullable', 'string'],
            'preferred_payment'   => ['nullable', Rule::in(['bank_transfer','telebirr','cbebirr','cheque','invoice'])],
            'bank_name'           => ['nullable', 'string', 'max:255'],
            'bank_account_name'   => ['nullable', 'string', 'max:255'],
            'bank_account_number' => ['nullable', 'string', 'max:255'],

            'license_document'    => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'tin_document'        => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'logo'                => ['nullable', 'file', 'mimes:jpg,jpeg,png,svg,webp', 'max:2048'],
        ]);

        DB::beginTransaction();
        try {
            foreach (['license_document', 'tin_document', 'logo'] as $field) {
                if ($request->hasFile($field)) {
                    $validated[$field] = $request->file($field)->store('corporate-docs', 'public');
                }
            }

            $validated['user_id']           = $user->id;
            $validated['status']            = 'pending';
            $validated['submitted_at']      = now();
            $validated['rejection_reason']  = null;
            $validated['reviewed_by']       = null;
            $validated['approved_at']       = null;
            $validated['rejected_at']       = null;
            $validated['company_size']      = $validated['company_size'] ?? 'small';
            $validated['preferred_payment'] = $validated['preferred_payment'] ?? 'bank_transfer';
            $validated['country']           = $validated['country'] ?? 'Ethiopia';

            if ($existing) {
                $existing->update($validated);
                $client = $existing;
            } else {
                $client = CorporateClient::create($validated);
            }

            DB::commit();

            // 🔔 In-app notification for the Marketing role
            Notification::send([
                'scope'       => 'role',
                'target_role' => 'Marketing',
                'title'       => 'New Corporate Client Application',
                'message'     => "{$client->company_name} submitted a corporate onboarding application.",
                'type'        => 'info',
                'href'        => "client-management/{$client->id}",
                'user_id'     => null,
            ]);

            return redirect()->route('client-onboarding.index')
                ->with('success', $existing
                    ? 'Application resubmitted. Our team will review it shortly.'
                    : 'Application submitted. Our team will review it shortly.');
        } catch (\Throwable $e) {
            DB::rollBack();
            return back()->withErrors([
                'error' => 'Failed to submit: ' . $e->getMessage(),
            ]);
        }
    }
}