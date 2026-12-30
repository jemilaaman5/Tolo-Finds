<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    protected $table = 'app_notifications';

    /**
     * The `app_notifications` table only has `created_at` — no `updated_at`.
     * Setting UPDATED_AT to null stops Eloquent from writing that column.
     */
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'type',
        'title',
        'body',
        'data',
        'read_at',
    ];

    protected $casts = [
        'data'       => 'array',
        'read_at'    => 'datetime',
        'created_at' => 'datetime',
    ];

    /* ─────────── Relationships ─────────── */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /* ─────────── Query scopes ─────────── */

    public function scopeForUser(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id);
    }

    public function scopeUnread(Builder $query): Builder
    {
        return $query->whereNull('read_at');
    }

    public function scopeRead(Builder $query): Builder
    {
        return $query->whereNotNull('read_at');
    }

    /* ─────────── Helpers ─────────── */

    public function isRead(): bool
    {
        return $this->read_at !== null;
    }

    public function markAsRead(): void
    {
        if (! $this->isRead()) {
            $this->forceFill(['read_at' => now()])->save();
        }
    }

    public function markAsUnread(): void
    {
        if ($this->isRead()) {
            $this->forceFill(['read_at' => null])->save();
        }
    }

    /**
     * Extract a safe internal href from the `data` JSON column.
     * Only allows relative paths that start with `/` and contain no scheme.
     */
    public function safeHref(): ?string
    {
        $href = $this->data['href'] ?? null;

        if (! is_string($href) || $href === '') {
            return null;
        }
        if (! str_starts_with($href, '/')) {
            return null;
        }
        if (str_contains($href, ':')) {
            return null;
        }

        return $href;
    }

    /* ─────────── Static factory ─────────── */

    /**
     * Convenience sender used across controllers.
     *
     * Accepts the "rich" payload and maps it to the real column names:
     *
     *   target_user_id / user_id    → recipient (user_id column)
     *   type                        → notification type
     *   title                       → heading
     *   body / message              → long text
     *   href                        → stored in data['href']
     *   scope                       → stored in data['scope']
     *   sender_id / actor_id        → stored in data[...]
     *   data                        → merged into the JSON blob
     */
    public static function send(array $payload): self
    {
        $recipientId = $payload['target_user_id']
            ?? $payload['user_id']
            ?? null;

        $body = $payload['body']
            ?? $payload['message']
            ?? '';

        $data = is_array($payload['data'] ?? null) ? $payload['data'] : [];

        if (! empty($payload['href'])) {
            $data['href'] = $payload['href'];
        }
        if (! empty($payload['scope'])) {
            $data['scope'] = $payload['scope'];
        }
        if (! empty($payload['sender_id'])) {
            $data['sender_id'] = $payload['sender_id'];
        }
        if (! empty($payload['actor_id'])) {
            $data['actor_id'] = $payload['actor_id'];
        }

        return self::create([
            'user_id' => $recipientId,
            'type'    => $payload['type']  ?? 'info',
            'title'   => $payload['title'] ?? '',
            'body'    => $body,
            'data'    => $data,
            'read_at' => null,
        ]);
    }
}