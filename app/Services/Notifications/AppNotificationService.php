<?php

namespace App\Services\Notifications;

use App\Models\AppNotification;
use App\Models\User;

class AppNotificationService
{
    public function create(
        int $userId,
        string $type,
        string $title,
        string $body,
        array $data = [],
    ): AppNotification {
        return AppNotification::query()->create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'data' => $data,
            'created_at' => now(),
        ]);
    }

    public function listForUser(User $user, int $limit = 50): array
    {
        $items = AppNotification::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return [
            'notifications' => $items->map->toApiPayload()->values()->all(),
            'unread_count' => $this->unreadCount($user),
        ];
    }

    public function unreadCount(User $user): int
    {
        return AppNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->count();
    }

    public function markRead(User $user, int $notificationId): ?AppNotification
    {
        $row = AppNotification::query()
            ->where('user_id', $user->id)
            ->where('id', $notificationId)
            ->first();

        if ($row !== null && $row->read_at === null) {
            $row->read_at = now();
            $row->save();
        }

        return $row;
    }

    public function markAllRead(User $user): void
    {
        AppNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    public function markReadByType(User $user, string $type): int
    {
        return AppNotification::query()
            ->where('user_id', $user->id)
            ->where('type', $type)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }
}
