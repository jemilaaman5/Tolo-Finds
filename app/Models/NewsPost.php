<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class NewsPost extends Model
{
    protected $fillable = [
        'admin_id', 'title', 'category', 'banner_path', 'gallery_paths', 'video_path',
        'short_description', 'content', 'audience', 'priority', 'status',
        'publish_at', 'expires_at', 'send_push', 'show_in_notifications', 'pin_to_home',
        'published_at', 'view_count',
    ];

    protected $casts = [
        'gallery_paths' => 'array',
        'audience' => 'array',
        'send_push' => 'boolean',
        'show_in_notifications' => 'boolean',
        'pin_to_home' => 'boolean',
        'publish_at' => 'datetime',
        'expires_at' => 'datetime',
        'published_at' => 'datetime',
        'view_count' => 'integer',
    ];

    public function publicUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return url(Storage::disk('public')->url($path));
    }

    public function isLive(): bool
    {
        if ($this->status !== 'published') {
            return false;
        }
        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }
        if ($this->publish_at && $this->publish_at->isFuture()) {
            return false;
        }

        return true;
    }

    /** @return array<string, mixed> */
    public function toApiPayload(): array
    {
        $gallery = collect($this->gallery_paths ?? [])
            ->map(fn ($p) => $this->publicUrl($p))
            ->filter()
            ->values()
            ->all();

        return [
            'id' => (int) $this->id,
            'title' => $this->title,
            'category' => $this->category,
            'banner_url' => $this->publicUrl($this->banner_path),
            'gallery_urls' => $gallery,
            'video_url' => $this->publicUrl($this->video_path),
            'short_description' => $this->short_description,
            'content' => $this->content,
            'audience' => $this->audience ?? ['all'],
            'priority' => $this->priority,
            'status' => $this->status,
            'publish_at' => $this->publish_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'published_at' => $this->published_at?->toIso8601String(),
            'pin_to_home' => (bool) $this->pin_to_home,
            'view_count' => (int) $this->view_count,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
