<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;

class Notifier
{
    /**
     * Send a notification to a single user.
     */
    public static function toUser(
        User|int $user,
        string $title,
        string $message,
        string $type = 'info',
        ?string $href = null,
        ?User $from = null,
    ): Notification {
        $userId = $user instanceof User ? $user->id : $user;

        return Notification::send([
            'user_id'        => $from?->id ?? auth()->id(),
            'scope'          => 'user',
            'target_user_id' => $userId,
            'title'          => $title,
            'message'        => $message,
            'type'           => $type,
            'href'           => $href,
        ]);
    }

    /**
     * Send to every user that has the given Spatie role.
     */
    public static function toRole(
        string $role,
        string $title,
        string $message,
        string $type = 'info',
        ?string $href = null,
        ?User $from = null,
    ): Notification {
        return Notification::send([
            'user_id'     => $from?->id ?? auth()->id(),
            'scope'       => 'role',
            'target_role' => $role,
            'title'       => $title,
            'message'     => $message,
            'type'        => $type,
            'href'        => $href,
        ]);
    }

    /**
     * Broadcast to every user of the app.
     */
    public static function toAll(
        string $title,
        string $message,
        string $type = 'info',
        ?string $href = null,
        ?User $from = null,
    ): Notification {
        return Notification::send([
            'user_id' => $from?->id ?? auth()->id(),
            'scope'   => 'all',
            'title'   => $title,
            'message' => $message,
            'type'    => $type,
            'href'    => $href,
        ]);
    }
}