<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Notification extends Model
{
    protected $fillable = [
        'user_id',
        'scope',
        'target_user_id',
        'target_role',
        'title',
        'message',
        'type',
        'href',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /* ─────────── Relationships ─────────── */

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function targetUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'target_user_id');
    }

    public function recipients(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'notification_user')
            ->withPivot('read_at')
            ->withTimestamps();
    }

    /* ─────────── Query scopes ─────────── */

    /**
     * Notifications visible to a given user:
     *  - scope=user & target_user_id = me
     *  - scope=role & target_role is one of my Spatie roles
     *  - scope=all
     */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        $roles = $user->getRoleNames()->all();

        return $query->where(function (Builder $q) use ($user, $roles) {
            $q->where(function (Builder $q) use ($user) {
                $q->where('scope', 'user')->where('target_user_id', $user->id);
            })
            ->orWhere(function (Builder $q) use ($roles) {
                if (! empty($roles)) {
                    $q->where('scope', 'role')->whereIn('target_role', $roles);
                } else {
                    $q->whereRaw('1 = 0'); // no roles → nothing
                }
            })
            ->orWhere('scope', 'all');
        });
    }

    /**
     * Only unread visible notifications.
     */
    public function scopeUnreadFor(Builder $query, User $user): Builder
    {
        return $query->visibleTo($user)
            ->where(function (Builder $q) use ($user) {
                // No pivot row at all → unread
                $q->whereDoesntHave('recipients', fn ($q) => $q->where('user_id', $user->id))
                  // Or pivot exists but read_at is null → unread
                  ->orWhereHas('recipients', fn ($q) => $q
                      ->where('user_id', $user->id)
                      ->whereNull('read_at'));
            });
    }

    /* ─────────── Helpers ─────────── */

    public function isReadBy(User $user): bool
    {
        $pivot = $this->recipients()->where('user_id', $user->id)->first();

        return $pivot && $pivot->pivot->read_at !== null;
    }

    public function markAsReadFor(User $user): void
    {
        $this->recipients()->syncWithoutDetaching([
            $user->id => ['read_at' => now()],
        ]);
    }

    public function markAsUnreadFor(User $user): void
    {
        $this->recipients()->updateExistingPivot($user->id, ['read_at' => null]);
    }

    /**
     * Dispatch a new notification.
     */
    public static function send(array $data): self
    {
        return static::create($data);
    }
}