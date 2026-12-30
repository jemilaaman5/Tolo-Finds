<?php

namespace App\Services\Sms;

use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsService
{
    /** Send a free-form SMS (booking alerts, etc.). */
    public function sendMessage(string $phone, string $message): bool
    {
        $provider = config('tolo.sms.provider', 'smsethiopia');

        return match ($provider) {
            'smsethiopia' => $this->sendViaSmsEthiopia($phone, $message),
            'africas_talking' => $this->sendViaAfricasTalking($phone, $message),
            'http' => $this->sendViaHttp($phone, $message),
            'log' => $this->sendViaLog($phone, $message, 'alert'),
            'custom' => $this->sendViaCustom($phone, $message, 'alert'),
            default => $this->sendViaSmsEthiopia($phone, $message),
        };
    }

    public function sendOtp(string $phone, string $code): bool
    {
        $message = "Your TOLO verification code is: {$code}. Valid for 10 minutes.";
        $provider = config('tolo.sms.provider', 'smsethiopia');

        return match ($provider) {
            'smsethiopia' => $this->sendViaSmsEthiopia($phone, $message),
            'africas_talking' => $this->sendViaAfricasTalking($phone, $message),
            'http' => $this->sendViaHttp($phone, $message),
            'log' => $this->sendViaLog($phone, $message, $code),
            'custom' => $this->sendViaCustom($phone, $message, $code),
            default => $this->sendViaSmsEthiopia($phone, $message),
        };
    }

    /**
     * SMSEthiopia API — POST {"msisdn","text"} with KEY header.
     *
     * @see https://smsethiopia.et/api/sms/send
     */
    protected function sendViaSmsEthiopia(string $phone, string $message): bool
    {
        $apiUrl = config('tolo.sms.api_url', 'https://smsethiopia.et/api/sms/send');
        $apiKey = config('tolo.sms.api_key');

        if (empty($apiKey)) {
            Log::error('TOLO SMS: TOLO_SMS_API_KEY not configured');

            return false;
        }

        $msisdn = PhoneNormalizer::toMsisdn($phone);
        if ($msisdn === null) {
            Log::error('TOLO SMS: invalid msisdn', ['phone' => $phone]);

            return false;
        }

        $payload = json_encode([
            'msisdn' => $msisdn,
            'text' => $message,
        ], JSON_UNESCAPED_UNICODE);

        try {
            if (function_exists('curl_init')) {
                return $this->sendViaSmsEthiopiaCurl($apiUrl, $apiKey, $payload, $msisdn);
            }

            return $this->sendViaSmsEthiopiaHttp($apiUrl, $apiKey, $payload, $msisdn);
        } catch (\Throwable $e) {
            Log::error('TOLO SMS smsethiopia send failed', ['error' => $e->getMessage()]);

            return false;
        }
    }

    protected function sendViaSmsEthiopiaCurl(
        string $apiUrl,
        string $apiKey,
        string $payload,
        string $msisdn,
    ): bool {
        $verifySsl = (bool) config('tolo.sms.verify_ssl', true);

        $ch = curl_init($apiUrl);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                'KEY: '.$apiKey,
                'Content-Type: application/json',
            ],
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_SSL_VERIFYPEER => $verifySsl,
            CURLOPT_SSL_VERIFYHOST => $verifySsl ? 2 : 0,
        ]);

        $body = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($body === false) {
            Log::error('TOLO SMS smsethiopia curl failed', [
                'error' => $curlError,
                'msisdn' => $msisdn,
            ]);

            return false;
        }

        Log::info('TOLO SMS smsethiopia response', [
            'http_code' => $httpCode,
            'body' => $body,
            'msisdn' => $msisdn,
        ]);

        return $this->isSmsEthiopiaSuccess((string) $body, $httpCode);
    }

    protected function sendViaSmsEthiopiaHttp(
        string $apiUrl,
        string $apiKey,
        string $payload,
        string $msisdn,
    ): bool {
        $verifySsl = (bool) config('tolo.sms.verify_ssl', true);

        $response = Http::connectTimeout(3)
            ->timeout(5)
            ->withOptions(['verify' => $verifySsl])
            ->withHeaders([
                'KEY' => $apiKey,
                'Content-Type' => 'application/json',
            ])
            ->withBody($payload, 'application/json')
            ->post($apiUrl);

        Log::info('TOLO SMS smsethiopia response', [
            'http_code' => $response->status(),
            'body' => $response->body(),
            'msisdn' => $msisdn,
        ]);

        return $this->isSmsEthiopiaSuccess($response->body(), $response->status());
    }

    protected function isSmsEthiopiaSuccess(string $body, int $httpCode): bool
    {
        if ($httpCode < 200 || $httpCode >= 300) {
            return false;
        }

        $json = json_decode($body, true);
        if (is_array($json)) {
            if (($json['sent'] ?? false) === true) {
                return true;
            }
            $status = strtolower((string) ($json['status'] ?? ''));
            if (in_array($status, ['success', 'ok', 'accepted'], true)) {
                return true;
            }
        }

        $lower = strtolower($body);

        return str_contains($lower, 'success') || str_contains($lower, 'accepted');
    }

    protected function sendViaCustom(string $phone, string $message, string $code): bool
    {
        $apiUrl = config('tolo.sms.api_url');
        $apiKey = config('tolo.sms.api_key');

        if (empty($apiUrl)) {
            Log::error('TOLO SMS: TOLO_SMS_API_URL not configured');

            return false;
        }

        try {
            $response = Http::connectTimeout(3)
                ->timeout(5)
                ->withHeaders([
                    'Authorization' => 'Bearer '.$apiKey,
                    'Accept' => 'application/json',
                ])
                ->post($apiUrl, [
                    'to' => $phone,
                    'message' => $message,
                    'sender' => config('tolo.sms.sender_id', 'TOLO'),
                ]);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::error('TOLO SMS custom send failed', ['error' => $e->getMessage()]);

            return false;
        }
    }

    protected function sendViaHttp(string $phone, string $message): bool
    {
        $template = config('tolo.sms.http_url');
        if (empty($template)) {
            return false;
        }

        $url = str_replace(
            ['{phone}', '{message}'],
            [urlencode($phone), urlencode($message)],
            $template
        );

        $method = strtoupper(config('tolo.sms.http_method', 'POST'));

        try {
            $response = $method === 'POST'
                ? Http::connectTimeout(3)->timeout(5)->post($url)
                : Http::connectTimeout(3)->timeout(5)->get($url);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::error('TOLO SMS http send failed', ['error' => $e->getMessage()]);

            return false;
        }
    }

    protected function sendViaAfricasTalking(string $phone, string $message): bool
    {
        $username = config('tolo.sms.africas_talking.username');
        $apiKey = config('tolo.sms.africas_talking.api_key');

        if (empty($username) || empty($apiKey)) {
            return false;
        }

        try {
            $response = Http::connectTimeout(3)
                ->timeout(5)
                ->withHeaders(['apiKey' => $apiKey])
                ->asForm()
                ->post('https://api.africastalking.com/version1/messaging', [
                    'username' => $username,
                    'to' => $phone,
                    'message' => $message,
                    'from' => config('tolo.sms.sender_id', 'TOLO'),
                ]);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::error('TOLO SMS AT send failed', ['error' => $e->getMessage()]);

            return false;
        }
    }

    /** Development only — writes OTP to laravel.log, never use in production. */
    protected function sendViaLog(string $phone, string $message, string $code): bool
    {
        Log::info('TOLO SMS OTP (dev)', ['phone' => $phone, 'code' => $code, 'message' => $message]);

        return app()->environment('local');
    }
}
