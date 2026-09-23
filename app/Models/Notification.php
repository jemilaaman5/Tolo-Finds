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
                    $q->whereRaw('1 = 0');
                }
            })
            ->orWhere('scope', 'all');
        });
    }

    public function scopeUnreadFor(Builder $query, User $user): Builder
    {
        return $query->visibleTo($user)
            ->where(function (Builder $q) use ($user) {
                $q->whereDoesntHave('recipients', fn ($q) => $q->where('user_id', $user->id))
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

    public static function send(array $data): self
    {
        return static::create($data);
    }

    /* ─────────── Safe href ─────────── */

    /**
     * Return the href only if it's a well-formed internal path.
     * Returns null for empty, absolute, or dangerous URLs.
     */
    public function safeHref(): ?string
    {
        if (empty($this->href)) {
            return null;
        }

        if (! str_starts_with($this->href, '/')) {
            return null;
        }

        if (str_contains($this->href, ':')) {
            return null;
        }

        return $this->href;
    }
}