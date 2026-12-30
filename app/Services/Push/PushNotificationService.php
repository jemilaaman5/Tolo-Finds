<?php

namespace App\Services\Push;

use App\Models\DevicePushToken;
use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PushNotificationService
{
    public function registerToken(
        User $user,
        string $token,
        string $platform = 'android',
        string $app = 'customer',
    ): void {
        DevicePushToken::query()->updateOrCreate(
            ['token' => $token],
            [
                'user_id' => $user->id,
                'platform' => $platform,
                'app' => $app,
            ]
        );
    }

    public function removeToken(string $token): void
    {
        DevicePushToken::query()->where('token', $token)->delete();
    }

    public function sendToUser(
        int $userId,
        string $title,
        string $body,
        array $data = [],
        ?string $app = null,
    ): void {
        $query = DevicePushToken::query()->where('user_id', $userId);
        if ($app !== null) {
            $query->where('app', $app);
        }

        $tokens = $query->pluck('token')->all();
        if ($tokens === []) {
            return;
        }

        $this->sendToTokens($tokens, $title, $body, $data);
    }

    public function notifyProvidersNewJob(ServiceOrder $order): void
    {
        // Prefer the full multi-channel booking alert (push + in-app + SMS fallback).
        try {
            app(\App\Services\Order\BookingAlertService::class)
                ->alertAssignedProviders($order);
        } catch (\Throwable $e) {
            Log::warning('notifyProvidersNewJob fallback', ['error' => $e->getMessage()]);
            $this->legacyNotifyProvidersNewJob($order);
        }
    }

    protected function legacyNotifyProvidersNewJob(ServiceOrder $order): void
    {
        $providerUserIds = collect();

        if ($order->provider_user_id) {
            $providerUserIds->push($order->provider_user_id);
        }

        if ($order->provider_id) {
            $profile = ProviderProfile::query()
                ->where('slug', $order->provider_id)
                ->first();
            if ($profile) {
                $providerUserIds->push($profile->user_id);
            }
        }

        $preSelected = $order->provider_user_id || $order->provider_id;

        if (! $preSelected && ! $order->top_up_paid) {
            return;
        }

        if (! $preSelected) {
            $serviceId = $order->service_item_id;
            if ($serviceId) {
                $matched = ProviderProfile::query()
                    ->where('is_available', true)
                    ->get()
                    ->filter(function (ProviderProfile $p) use ($serviceId) {
                        $ids = $p->service_item_ids ?? [];

                        return in_array($serviceId, $ids, true);
                    })
                    ->pluck('user_id');

                $providerUserIds = $providerUserIds->merge($matched);
            }
        }

        $title = 'New job request';
        $body = "{$order->service_name} · ETB ".number_format($order->price_etb, 0);
        $data = [
            'type' => 'incoming_booking',
            'order_id' => $order->id,
        ];

        foreach ($providerUserIds->unique() as $userId) {
            $this->sendToUser((int) $userId, $title, $body, $data, 'provider');
        }
    }

    public function notifyCustomerOrderUpdate(ServiceOrder $order, string $title, string $body): void
    {
        $this->sendToUser(
            (int) $order->user_id,
            $title,
            $body,
            [
                'type' => 'order_update',
                'order_id' => $order->id,
            ],
            'customer',
        );
    }

    protected function sendToTokens(array $tokens, string $title, string $body, array $data): void
    {
        $serverKey = config('tolo.fcm.server_key');
        if (empty($serverKey)) {
            Log::debug('FCM skipped: FCM_SERVER_KEY not configured', [
                'title' => $title,
                'tokens' => count($tokens),
            ]);

            return;
        }

        $type = (string) ($data['type'] ?? 'incoming_booking');
        $isBooking = $type === 'incoming_booking';
        $isChat = $type === 'chat_message' || $type === 'message';

        $channelId = $isBooking ? 'tolo_incoming_booking' : ($isChat ? 'tolo_chat' : 'tolo_default');
        $sound = $isBooking ? 'incoming_booking_ring' : 'default';

        foreach (array_chunk($tokens, 500) as $chunk) {
            try {
                $payload = [
                    'registration_ids' => $chunk,
                    'priority' => 'high',
                    'content_available' => true,
                    'data' => array_map('strval', array_merge($data, [
                        'title' => $title,
                        'body' => $body,
                        'type' => $type,
                    ])),
                    'notification' => [
                        'title' => $title,
                        'body' => $body,
                        'sound' => $sound,
                        'android_channel_id' => $channelId,
                        'channel_id' => $channelId,
                    ],
                    'android' => [
                        'priority' => 'high',
                        'ttl' => '0s',
                        'notification' => [
                            'title' => $title,
                            'body' => $body,
                            'sound' => $sound,
                            'channel_id' => $channelId,
                            'notification_priority' => $isBooking ? 'PRIORITY_MAX' : 'PRIORITY_HIGH',
                            'visibility' => 'PUBLIC',
                        ],
                    ],
                ];

                Http::withHeaders([
                    'Authorization' => 'key='.$serverKey,
                    'Content-Type' => 'application/json',
                ])->post('https://fcm.googleapis.com/fcm/send', $payload);
            } catch (\Throwable $e) {
                Log::warning('FCM send failed: '.$e->getMessage());
            }
        }
    }
}
