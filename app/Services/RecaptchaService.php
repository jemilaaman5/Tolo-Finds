<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RecaptchaService
{
    /**
     * Verify a Google reCAPTCHA v2 (checkbox) token.
     *
     * v2 has no score — we only care whether Google says the token
     * is valid (`success === true`) or not.
     *
     * @return array{success: bool, message: string}
     */
    public function verify(string $token, ?string $ip = null): array
    {
        $secret  = config('services.recaptcha.secret_key');
        $enabled = config('services.recaptcha.enabled', true);

        // Skip verification when disabled or unconfigured (dev / test)
        if (! $enabled || empty($secret)) {
            return [
                'success' => true,
                'message' => 'reCAPTCHA disabled',
            ];
        }

        // Empty token always fails
        if (trim($token) === '') {
            return [
                'success' => false,
                'message' => 'Please complete the reCAPTCHA challenge.',
            ];
        }

        try {
            $response = Http::asForm()
                ->timeout(5)
                ->post('https://www.google.com/recaptcha/api/siteverify', [
                    'secret'   => $secret,
                    'response' => $token,
                    'remoteip' => $ip,
                ]);

            if (! $response->successful()) {
                Log::warning('reCAPTCHA request failed', [
                    'status' => $response->status(),
                    'body'   => $response->body(),
                ]);

                return [
                    'success' => false,
                    'message' => 'Verification service unavailable. Please try again.',
                ];
            }

            $body = $response->json();

            if (! ($body['success'] ?? false)) {
                // Google may return error codes like: timeout-or-duplicate,
                // invalid-input-response, etc. Include the first for logs.
                Log::info('reCAPTCHA rejected token', [
                    'error_codes' => $body['error-codes'] ?? [],
                ]);

                return [
                    'success' => false,
                    'message' => 'reCAPTCHA verification failed. Please try again.',
                ];
            }

            return [
                'success' => true,
                'message' => 'OK',
            ];
        } catch (\Throwable $e) {
            Log::error('reCAPTCHA exception', [
                'error' => $e->getMessage(),
            ]);

            return [
                'success' => false,
                'message' => 'Verification error. Please try again.',
            ];
        }
    }
}