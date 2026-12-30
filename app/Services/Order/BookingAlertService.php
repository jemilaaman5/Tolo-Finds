<?php

namespace App\Services\Order;

use App\Models\DevicePushToken;
use App\Models\OrderProviderDecline;
use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Services\Notifications\AppNotificationService;
use App\Services\Push\PushNotificationService;
use App\Services\Sms\SmsService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Instant booking alerts: push, in-app, optional SMS, timeout + reassignment.
 */
class BookingAlertService
{
    public const RESPOND_SECONDS = 45;

    public function __construct(
        protected PushNotificationService $push,
        protected AppNotificationService $notifications,
        protected SmsService $sms,
    ) {}

    public function alertAssignedProviders(ServiceOrder $order): void
    {
        $providerUserIds = $this->targetProviderUserIds($order);
        if ($providerUserIds === []) {
            return;
        }

        Cache::put(
            $this->alertStartedKey($order->id),
            now()->timestamp,
            now()->addMinutes(30),
        );

        $title = 'Incoming booking call';
        $body = $this->alertBody($order);
        $data = $this->alertData($order);

        foreach ($providerUserIds as $userId) {
            if ($this->providerHasDeclined($order, (int) $userId)) {
                continue;
            }

            $this->notifications->create(
                (int) $userId,
                'new_job',
                $title,
                $body,
                [
                    'order_id' => $order->id,
                    'type' => 'incoming_booking',
                ],
            );

            $hasPush = DevicePushToken::query()
                ->where('user_id', $userId)
                ->where('app', 'provider')
                ->exists();

            $this->push->sendToUser(
                (int) $userId,
                $title,
                $body,
                $data,
                'provider',
            );

            // SMS only after the provider misses the in-app alert window — not on first alert.
            // In-app push + polling in Tolo Pro is the primary call-style alert.
            if (! $hasPush) {
                Log::info('Booking alert: no provider FCM token — in-app alert relies on Tolo Pro polling', [
                    'user_id' => $userId,
                    'order_id' => $order->id,
                ]);
            }
        }
    }

    /**
     * Expire unanswered pending bookings and try the next nearby provider.
     */
    public function expireUnansweredAlerts(): int
    {
        $handled = 0;

        $orders = ServiceOrder::queryActive()
            ->where('status', 'pending')
            ->where(function ($q) {
                $q->whereNotNull('provider_user_id')
                    ->orWhereNotNull('provider_id');
            })
            ->orderBy('created_at')
            ->limit(80)
            ->get();

        foreach ($orders as $order) {
            $started = Cache::get($this->alertStartedKey($order->id));
            if ($started === null) {
                // Backfill for orders created before cache key existed.
                $started = $order->created_at?->timestamp ?? time();
                Cache::put(
                    $this->alertStartedKey($order->id),
                    $started,
                    now()->addMinutes(30),
                );
            }

            if ((time() - (int) $started) < self::RESPOND_SECONDS) {
                continue;
            }

            try {
                $this->handleNoResponse($order);
                $handled++;
            } catch (\Throwable $e) {
                Log::warning('expireUnansweredAlerts failed', [
                    'order_id' => $order->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $handled;
    }

    public function handleProviderDecline(ServiceOrder $order, User $provider, ?string $reason = null): void
    {
        $this->recordDecline($order, (int) $provider->id);

        $this->push->notifyCustomerOrderUpdate(
            $order,
            'Provider unavailable',
            "{$provider->displayName()} is unavailable for your {$order->service_name} request. Searching for another provider…",
        );

        $this->notifications->create(
            (int) $order->user_id,
            'booking_declined',
            'Provider unavailable',
            "We are finding another nearby provider for {$order->service_name}.",
            ['order_id' => $order->id],
        );

        $this->reassignToNextProvider($order, (int) $provider->id);
    }

    public function handleNoResponse(ServiceOrder $order): void
    {
        $excludeId = $order->provider_user_id ? (int) $order->provider_user_id : null;
        if ($excludeId) {
            $this->recordDecline($order, $excludeId);
        }

        $order->update(['status' => 'no_response']);
        $this->logStatus($order->id, 'no_response', 'Provider did not respond in time');

        $this->push->notifyCustomerOrderUpdate(
            $order->fresh(),
            'No response yet',
            "Your {$order->service_name} request timed out. Searching for another nearby provider…",
        );

        $this->notifications->create(
            (int) $order->user_id,
            'booking_no_response',
            'No response yet',
            "We are finding another nearby provider for {$order->service_name}.",
            ['order_id' => $order->id],
        );

        $this->reassignToNextProvider($order->fresh(), $excludeId);
    }

    public function reassignToNextProvider(ServiceOrder $order, ?int $excludeUserId = null): bool
    {
        $next = $this->findNextProvider($order, $excludeUserId);
        if (! $next) {
            $order->update(['status' => 'cancelled']);
            $this->logStatus($order->id, 'cancelled', 'No more nearby providers available');
            $fresh = $order->fresh();
            $this->push->notifyCustomerOrderUpdate(
                $fresh,
                'No providers available',
                "We could not find another provider for {$order->service_name}. Please try again.",
            );
            $this->notifications->create(
                (int) $fresh->user_id,
                'booking_cancelled',
                'No providers available',
                "We could not find another provider for {$fresh->service_name}. Please try again.",
                ['order_id' => $fresh->id],
            );

            return false;
        }

        $updates = [
            'status' => 'pending',
            'provider_user_id' => $next->user_id,
            'provider_id' => $next->slug,
            'provider_name' => $next->user?->displayName() ?? $next->slug,
            'provider_phone' => $next->user?->phone ?? '',
        ];

        foreach (array_keys($updates) as $column) {
            if (! Schema::hasColumn('service_orders', $column)) {
                unset($updates[$column]);
            }
        }

        $order->update($updates);
        $this->logStatus($order->id, 'pending', 'Reassigned to next nearby provider');

        Cache::put(
            $this->alertStartedKey($order->id),
            now()->timestamp,
            now()->addMinutes(30),
        );

        $fresh = $order->fresh();
        $this->alertAssignedProviders($fresh);

        $this->push->notifyCustomerOrderUpdate(
            $fresh,
            'New provider notified',
            "We sent your {$fresh->service_name} request to another nearby provider.",
        );
        $this->notifications->create(
            (int) $fresh->user_id,
            'booking_reassigned',
            'New provider notified',
            "We sent your {$fresh->service_name} request to another nearby provider.",
            ['order_id' => $fresh->id],
        );

        return true;
    }

    protected function findNextProvider(ServiceOrder $order, ?int $excludeUserId): ?ProviderProfile
    {
        $declined = [];
        if (Schema::hasTable('order_provider_declines')) {
            $declined = OrderProviderDecline::query()
                ->where('order_id', $order->id)
                ->pluck('provider_user_id')
                ->map(fn ($id) => (int) $id)
                ->all();
        }
        if ($excludeUserId) {
            $declined[] = $excludeUserId;
        }
        $declined = array_values(array_unique($declined));

        $serviceId = $order->service_item_id;
        $candidates = ProviderProfile::query()
            ->with('user')
            ->where('is_available', true)
            ->when($declined !== [], fn ($q) => $q->whereNotIn('user_id', $declined))
            ->get()
            ->filter(function (ProviderProfile $p) use ($serviceId) {
                if (! $serviceId) {
                    return true;
                }
                $ids = (array) ($p->service_item_ids ?? []);
                $cats = (array) ($p->categories ?? []);

                return in_array($serviceId, $ids, true) || in_array($serviceId, $cats, true) || empty($ids);
            })
            ->values();

        if ($candidates->isEmpty()) {
            return null;
        }

        // Prefer nearest when order has coordinates.
        if ($order->latitude && $order->longitude) {
            $sorted = $candidates->sortBy(function (ProviderProfile $p) use ($order) {
                $lat = $p->latitude ?? $p->user?->latitude ?? null;
                $lng = $p->longitude ?? $p->user?->longitude ?? null;
                if ($lat === null || $lng === null) {
                    return PHP_FLOAT_MAX;
                }

                return $this->haversineKm(
                    (float) $order->latitude,
                    (float) $order->longitude,
                    (float) $lat,
                    (float) $lng,
                );
            });

            return $sorted->first();
        }

        return $candidates->first();
    }

    protected function targetProviderUserIds(ServiceOrder $order): array
    {
        $ids = collect();

        if ($order->provider_user_id) {
            $ids->push((int) $order->provider_user_id);
        }

        if ($order->provider_id) {
            $profile = ProviderProfile::query()->where('slug', $order->provider_id)->first();
            if ($profile) {
                $ids->push((int) $profile->user_id);
            }
        }

        $preSelected = $order->provider_user_id || $order->provider_id;
        if (! $preSelected) {
            $serviceId = $order->service_item_id;
            if ($serviceId) {
                $matched = ProviderProfile::query()
                    ->where('is_available', true)
                    ->get()
                    ->filter(function (ProviderProfile $p) use ($serviceId) {
                        $ids = (array) ($p->service_item_ids ?? []);
                        $cats = (array) ($p->categories ?? []);

                        return in_array($serviceId, $ids, true) || in_array($serviceId, $cats, true) || empty($ids);
                    })
                    ->pluck('user_id');
                $ids = $ids->merge($matched);
            }
        }

        $declined = $this->declinedProviderUserIds($order);

        return $ids->unique()->filter()->reject(
            fn ($id) => in_array((int) $id, $declined, true),
        )->values()->all();
    }

    protected function declinedProviderUserIds(ServiceOrder $order): array
    {
        if (! Schema::hasTable('order_provider_declines')) {
            return [];
        }

        return OrderProviderDecline::query()
            ->where('order_id', $order->id)
            ->pluck('provider_user_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    protected function providerHasDeclined(ServiceOrder $order, int $providerUserId): bool
    {
        return in_array($providerUserId, $this->declinedProviderUserIds($order), true);
    }

    protected function alertBody(ServiceOrder $order): string
    {
        $customer = $order->user?->displayName() ?? 'Customer';
        $loc = $order->location_label ?: ($order->address ?: 'Addis Ababa');

        return "{$customer} · {$order->service_name} · {$loc} · ETB "
            .number_format((float) $order->price_etb, 0);
    }

    protected function alertData(ServiceOrder $order): array
    {
        return [
            'type' => 'incoming_booking',
            'order_id' => (string) $order->id,
            'customer_name' => (string) ($order->user?->displayName() ?? 'Customer'),
            'service_name' => (string) $order->service_name,
            'address' => (string) ($order->location_label ?: $order->address ?: ''),
            'price_etb' => (string) number_format((float) $order->price_etb, 0, '.', ''),
            'preferred_at' => $order->preferred_at?->toIso8601String() ?? '',
            'latitude' => (string) ($order->latitude ?? ''),
            'longitude' => (string) ($order->longitude ?? ''),
            'respond_seconds' => (string) self::RESPOND_SECONDS,
            // Backward-compatible alias
            'new_job' => '1',
        ];
    }

    protected function sendOfflineSms(int $providerUserId, ServiceOrder $order): void
    {
        $user = User::query()->find($providerUserId);
        $phone = $user?->phone;
        if (! $phone) {
            return;
        }

        $message = 'TOLO: New booking request — '
            .$order->service_name
            .' · ETB '.number_format((float) $order->price_etb, 0)
            .'. Open Tolo Pro to Accept or Decline within '
            .self::RESPOND_SECONDS.'s.';

        try {
            $this->sms->sendMessage($phone, $message);
        } catch (\Throwable $e) {
            Log::warning('Booking SMS failed', [
                'user_id' => $providerUserId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function alertStartedKey(string $orderId): string
    {
        return 'booking_alert_started_'.$orderId;
    }

    protected function recordDecline(ServiceOrder $order, int $providerUserId): void
    {
        if (! Schema::hasTable('order_provider_declines')) {
            return;
        }

        OrderProviderDecline::query()->firstOrCreate([
            'order_id' => $order->id,
            'provider_user_id' => $providerUserId,
        ]);
    }

    protected function haversineKm(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earth = 6371;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;

        return $earth * (2 * atan2(sqrt($a), sqrt(1 - $a)));
    }

    protected function logStatus(string $orderId, string $status, ?string $note = null): void
    {
        if (! Schema::hasTable('order_status_logs')) {
            return;
        }

        try {
            \App\Models\OrderStatusLog::query()->create([
                'order_id' => $orderId,
                'status' => $status,
                'note' => $note,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            // non-fatal
        }
    }
}
