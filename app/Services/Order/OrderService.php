<?php

namespace App\Services\Order;

use App\Exceptions\ToloApiException;
use App\Models\OrderRating;
use App\Models\OrderStatusLog;
use App\Models\ProviderProfile;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Support\MediaPaths;
use App\Support\ServiceCatalog;
use App\Services\Push\PushNotificationService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class OrderService
{
    public function __construct(
        protected PushNotificationService $push,
        protected \App\Services\Loyalty\LoyaltyService $loyalty,
        protected BookingAlertService $bookingAlerts,
    ) {}
    public function listForUser(User $user, bool $trashed = false, int $limit = 10, int $page = 1): array
    {
        $limit = max(10, min($limit, 100));
        $page = max(1, $page);
        $offset = ($page - 1) * $limit;

        $query = ServiceOrder::query()
            ->with('rating')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at');

        $this->applyTrashScope($query, $trashed);

        $total = (clone $query)->count();

        $orders = $query
            ->offset($offset)
            ->limit($limit)
            ->get()
            ->map(fn (ServiceOrder $order) => $order->toApiPayload())
            ->values()
            ->all();

        return [
            'orders' => $orders,
            'meta' => [
                'total' => $total,
                'page' => $page,
                'per_page' => $limit,
                'has_more' => ($offset + count($orders)) < $total,
            ],
        ];
    }

    public function create(User $user, array $data, ?UploadedFile $beforePhoto = null): array
    {
        $id = trim((string) ($data['id'] ?? ''));
        if ($id === '') {
            $id = 'ORD-'.Str::lower(Str::random(12));
        }

        $provider = $this->normalizeProviderFields($data);
        $beforePath = $this->storeOrderBeforePhoto($beforePhoto, $id);

        $updates = [
            'service_item_id' => $data['service_item_id'],
            'service_name' => $data['service_name'],
            'category_title' => $data['category_title'] ?? '',
            'category_emoji' => $data['category_emoji'] ?? null,
            'status' => 'pending',
            'address' => $data['address'],
            'notes' => $data['notes'] ?? null,
            'before_photo_path' => $beforePath,
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'location_label' => $data['location_label'] ?? null,
            'is_live_location' => ! empty($data['is_live_location']),
            'preferred_at' => $data['preferred_at'] ?? null,
            'provider_id' => $provider['provider_id'],
            'provider_name' => $provider['provider_name'],
            'provider_phone' => $provider['provider_phone'],
            'provider_user_id' => $provider['provider_user_id'],
            'price_etb' => (float) ($data['price_etb'] ?? 0),
            'top_up_paid' => filter_var($data['top_up_paid'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'completion_ad_seen' => ! empty($data['completion_ad_seen']),
        ];

        if (Schema::hasColumn('service_orders', 'issue_size')) {
            $issueSize = strtolower(trim((string) ($data['issue_size'] ?? '')));
            if (in_array($issueSize, ['light', 'medium', 'heavy'], true)) {
                $updates['issue_size'] = $issueSize;
            }
        }

        foreach (array_keys($updates) as $column) {
            if (! Schema::hasColumn('service_orders', $column)) {
                unset($updates[$column]);
            }
        }

        $order = ServiceOrder::query()->updateOrCreate(
            ['id' => $id, 'user_id' => $user->id],
            $updates
        );

        if ($order->wasRecentlyCreated) {
            try {
                $this->logStatus($order->id, 'pending', 'Order created from mobile');
            } catch (\Throwable $e) {
                // Ignore log status failure
            }
        }

        $fresh = $order->fresh();

        if ($order->wasRecentlyCreated) {
            try {
                app(\App\Services\Notifications\AppNotificationService::class)->create(
                    $user->id,
                    'order_created',
                    'Order placed',
                    "{$fresh->service_name} · {$fresh->id}",
                    ['order_id' => $fresh->id],
                );
            } catch (\Throwable $e) {
                // Ignore notification failure
            }
        }

        if ($order->wasRecentlyCreated) {
            try {
                $this->bookingAlerts->alertAssignedProviders($fresh);
            } catch (\Throwable $e) {
                // Ignore alert failure
            }
        }
        if ($fresh->provider_user_id) {
            try {
                app(\App\Services\Chat\ChatService::class)
                    ->attachProviderToOrderThread($fresh);
            } catch (\Throwable $e) {
                // Ignore chat failure
            }
        }

        return ['order' => $fresh->toApiPayload()];
    }

    protected function storeOrderBeforePhoto(?UploadedFile $file, string $orderId): ?string
    {
        if ($file === null) {
            return null;
        }

        $ext = $file->getClientOriginalExtension() ?: 'jpg';

        $dir = MediaPaths::orderPhotoDir($orderId);
        MediaPaths::ensureDirectory($dir);

        return $file->storeAs(
            $dir,
            'before_'.Str::lower(Str::random(10)).'.'.$ext,
            'public',
        );
    }

    public function show(User $user, string $orderId): array
    {
        $order = $this->findOwnedOrder($user, $orderId);

        return ['order' => $order->toApiPayload()];
    }

    public function update(User $user, string $orderId, array $data): array
    {
        $order = $this->findOwnedOrder($user, $orderId);

        if (in_array($order->status, ['completed', 'cancelled'], true)) {
            throw new ToloApiException('Order cannot be updated', 422);
        }

        $updates = [];
        foreach (['address', 'notes', 'latitude', 'longitude', 'location_label'] as $field) {
            if (array_key_exists($field, $data)) {
                $updates[$field] = $data[$field];
            }
        }
        if (array_key_exists('is_live_location', $data)) {
            $updates['is_live_location'] = (bool) $data['is_live_location'];
        }

        if ($updates === []) {
            throw new ToloApiException('No valid fields to update', 422);
        }

        $order->update($updates);
        $this->logStatus($order->id, $order->status, 'Location/details updated by customer');

        return ['ok' => true, 'order' => $order->fresh()->toApiPayload()];
    }

    public function updateStatus(User $user, string $orderId, array $data): array
    {
        $order = $this->findOwnedOrder($user, $orderId);

        $allowed = ['pending', 'confirmed', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled'];
        $status = $data['status'] ?? $order->status;
        if (! in_array($status, $allowed, true)) {
            throw new ToloApiException('Invalid status', 422);
        }

        if ($status === 'cancelled' && ! in_array($order->status, ['pending', 'confirmed'], true)) {
            throw new ToloApiException('Order cannot be cancelled in current status', 422);
        }

        $updates = ['status' => $status];
        if ($status === 'completed' && ! array_key_exists('top_up_paid', $data)) {
            $updates['top_up_paid'] = true;
        } elseif (array_key_exists('top_up_paid', $data)) {
            $updates['top_up_paid'] = (bool) $data['top_up_paid'];
        }
        if (array_key_exists('completion_ad_seen', $data)) {
            $updates['completion_ad_seen'] = (bool) $data['completion_ad_seen'];
        }

        $order->update($updates);
        $this->logStatus($order->id, $status, 'Updated from mobile');

        $fresh = $order->fresh();
        if ($status === 'completed') {
            $this->loyalty->onOrderCompleted($fresh);
        } elseif ($status === 'cancelled') {
            $this->loyalty->onOrderCancelled($fresh, $user);
        }

        if (! empty($updates['top_up_paid']) && $fresh->top_up_paid) {
            $this->bookingAlerts->alertAssignedProviders($fresh);
        }

        return ['ok' => true, 'order' => $fresh->toApiPayload()];
    }

    public function submitReview(
        User $user,
        string $orderId,
        int $rating,
        ?string $review = null,
        ?UploadedFile $beforePhoto = null,
        ?UploadedFile $afterPhoto = null,
    ): array {
        if ($rating < 1 || $rating > 5) {
            throw new ToloApiException('Rating must be between 1 and 5', 422);
        }

        $order = $this->findOwnedOrder($user, $orderId);

        if ($order->status !== 'completed') {
            throw new ToloApiException('You can only rate completed orders', 422);
        }

        if (! $order->provider_user_id) {
            throw new ToloApiException('No provider assigned to this order', 422);
        }

        if (OrderRating::query()->where('order_id', $order->id)->exists()) {
            throw new ToloApiException('You already rated this order', 422);
        }

        $beforePath = $this->storeReviewPhoto($beforePhoto, (int) $order->provider_user_id, 'before');
        $afterPath = $this->storeReviewPhoto($afterPhoto, (int) $order->provider_user_id, 'after');
        $hasPhotos = $beforePath !== null || $afterPath !== null;

        OrderRating::query()->create([
            'order_id' => $order->id,
            'user_id' => $user->id,
            'provider_user_id' => $order->provider_user_id,
            'rating' => $rating,
            'review' => $review,
            'has_photos' => $hasPhotos,
            'before_photo_path' => $beforePath,
            'after_photo_path' => $afterPath,
        ]);

        $this->recalculateProviderRating((int) $order->provider_user_id);
        $this->loyalty->onReviewSubmitted($user, $order, $rating, $hasPhotos);

        return [
            'ok' => true,
            'order' => $order->fresh()->load('rating')->toApiPayload(),
        ];
    }

    protected function storeReviewPhoto(
        ?UploadedFile $file,
        int $providerUserId,
        string $prefix,
    ): ?string {
        if ($file === null) {
            return null;
        }

        $ext = $file->getClientOriginalExtension() ?: 'jpg';

        $dir = MediaPaths::reviewPhotoDir($providerUserId);
        MediaPaths::ensureDirectory($dir);

        return $file->storeAs(
            $dir,
            $prefix.'_'.Str::lower(Str::random(10)).'.'.$ext,
            'public',
        );
    }

    protected function recalculateProviderRating(int $providerUserId): void
    {
        $profile = ProviderProfile::query()->where('user_id', $providerUserId)->first();
        if (! $profile) {
            return;
        }

        $avg = OrderRating::query()
            ->where('provider_user_id', $providerUserId)
            ->avg('rating');

        $profile->update(['rating' => round((float) $avg, 2)]);
    }

    public function trash(User $user, string $orderId): array
    {
        $order = $this->findOwnedOrder($user, $orderId);

        if (ServiceOrder::supportsSoftTrash()) {
            $order->update(['deleted_at' => now()]);
        } else {
            $order->delete();
        }

        return ['ok' => true, 'message' => 'Order moved to trash'];
    }

    public function restore(User $user, string $orderId): array
    {
        if (! ServiceOrder::supportsSoftTrash()) {
            throw new ToloApiException('Trash restore is not available', 422);
        }

        $order = ServiceOrder::query()
            ->where('user_id', $user->id)
            ->where('id', $orderId)
            ->whereNotNull('deleted_at')
            ->first();

        if (! $order) {
            throw new ToloApiException('Order not found in trash', 404);
        }

        $order->update(['deleted_at' => null]);

        return ['ok' => true, 'order' => $order->fresh()->toApiPayload()];
    }

    public function forceDelete(User $user, string $orderId): array
    {
        $query = ServiceOrder::query()
            ->where('user_id', $user->id)
            ->where('id', $orderId);

        if (ServiceOrder::supportsSoftTrash()) {
            $query->whereNotNull('deleted_at');
        }

        $order = $query->first();

        if (! $order) {
            throw new ToloApiException('Order not found in trash', 404);
        }

        $order->delete();

        return ['ok' => true, 'message' => 'Order permanently deleted'];
    }

    protected function applyTrashScope($query, bool $trashed): void
    {
        if (! ServiceOrder::supportsSoftTrash()) {
            return;
        }

        if ($trashed) {
            $query->whereNotNull('deleted_at');
        } else {
            $query->whereNull('deleted_at');
        }
    }

    protected function normalizeProviderFields(array $data): array
    {
        $providerId = trim((string) ($data['provider_id'] ?? ''));
        $providerUserId = $data['provider_user_id'] ?? null;

        // Placeholder catalog partner → open marketplace pool for real providers.
        if ($providerId === '' || $providerId === 'prov_default') {
            return [
                'provider_id' => null,
                'provider_user_id' => null,
                'provider_name' => $data['provider_name'] ?? null,
                'provider_phone' => $data['provider_phone'] ?? null,
            ];
        }

        if ($providerUserId === null || $providerUserId === '') {
            $profile = ProviderProfile::query()
                ->where('slug', $providerId)
                ->first();
            if ($profile) {
                $providerUserId = $profile->user_id;
            }
        }

        return [
            'provider_id' => $providerId,
            'provider_user_id' => $providerUserId,
            'provider_name' => $data['provider_name'] ?? null,
            'provider_phone' => $data['provider_phone'] ?? null,
        ];
    }

    protected function findOwnedOrder(User $user, string $orderId): ServiceOrder
    {
        $order = ServiceOrder::queryActive()
            ->with('rating')
            ->where('user_id', $user->id)
            ->where('id', $orderId)
            ->first();

        if (! $order) {
            throw new ToloApiException('Order not found', 404);
        }

        return $order;
    }

    protected function logStatus(string $orderId, string $status, ?string $note = null): void
    {
        OrderStatusLog::query()->create([
            'order_id' => $orderId,
            'status' => $status,
            'note' => $note,
            'created_at' => now(),
        ]);
    }
}
