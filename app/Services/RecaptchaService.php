<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RecaptchaService
{
    /**
     * Verify a reCAPTCHA v3 token against Google's API.
     *
     * @return array{success: bool, score: float, message: string}
     */
    public function verify(string $token, ?string $ip = null): array
    {
        $secret = config('services.recaptcha.secret_key');
        $enabled = config('services.recaptcha.enabled', true);

        // Skip verification in dev / when disabled
        if (! $enabled || empty($secret)) {
            return [
                'success' => true,
                'score'   => 1.0,
                'message' => 'reCAPTCHA disabled',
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
                Log::warning('reCAPTCHA request failed', ['status' => $response->status()]);
                return [
                    'success' => false,
                    'score'   => 0.0,
                    'message' => 'Verification service unavailable.',
                ];
            }

            $body = $response->json();

            if (! ($body['success'] ?? false)) {
                return [
                    'success' => false,
                    'score'   => 0.0,
                    'message' => 'reCAPTCHA verification failed.',
                ];
            }

            $score   = (float) ($body['score'] ?? 0.0);
            $minScore = (float) config('services.recaptcha.min_score', 0.5);

            if ($score < $minScore) {
                return [
                    'success' => false,
                    'score'   => $score,
                    'message' => 'Suspicious activity detected. Please try again.',
                ];
            }

            return [
                'success' => true,
                'score'   => $score,
                'message' => 'OK',
            ];
        } catch (\Throwable $e) {
            Log::error('reCAPTCHA exception', ['error' => $e->getMessage()]);
            return [
                'success' => false,
                'score'   => 0.0,
                'message' => 'Verification error.',
            ];
        }
    }
}