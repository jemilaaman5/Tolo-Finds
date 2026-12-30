<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Blog extends Model
{
    protected $fillable = [
        'user_id', 'author_role', 'title', 'category', 'cover_path', 'gallery_paths',
        'short_description', 'content', 'tags', 'visibility',
        'allow_comments', 'allow_likes', 'allow_sharing',
        'status', 'rejection_reason', 'published_at',
        'view_count', 'like_count', 'comment_count', 'share_count', 'save_count',
    ];

    protected $casts = [
        'gallery_paths' => 'array',
        'tags' => 'array',
        'allow_comments' => 'boolean',
        'allow_likes' => 'boolean',
        'allow_sharing' => 'boolean',
        'published_at' => 'datetime',
        'view_count' => 'integer',
        'like_count' => 'integer',
        'comment_count' => 'integer',
        'share_count' => 'integer',
        'save_count' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(BlogLike::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(BlogComment::class)->orderByDesc('created_at');
    }

    public function saves(): HasMany
    {
        return $this->hasMany(BlogSave::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(BlogReport::class);
    }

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

    /** @return array<string, mixed> */
    public function toApiPayload(?int $viewerId = null, bool $includePrivate = false, bool $withComments = false): array
    {
        $liked = false;
        $saved = false;
        if ($viewerId) {
            $liked = $this->relationLoaded('likes')
                ? $this->likes->contains('user_id', $viewerId)
                : $this->likes()->where('user_id', $viewerId)->exists();
            $saved = $this->relationLoaded('saves')
                ? $this->saves->contains('user_id', $viewerId)
                : $this->saves()->where('user_id', $viewerId)->exists();
        }

        $gallery = collect($this->gallery_paths ?? [])
            ->map(fn ($p) => $this->publicUrl($p))
            ->filter()
            ->values()
            ->all();

        $payload = [
            'id' => (int) $this->id,
            'user_id' => (int) $this->user_id,
            'author_role' => $this->author_role,
            'author_name' => $this->user?->displayName(),
            'title' => $this->title,
            'category' => $this->category,
            'cover_url' => $this->publicUrl($this->cover_path),
            'gallery_urls' => $gallery,
            'short_description' => $this->short_description,
            'content' => $this->content,
            'tags' => $this->tags ?? [],
            'visibility' => $this->visibility,
            'allow_comments' => (bool) $this->allow_comments,
            'allow_likes' => (bool) $this->allow_likes,
            'allow_sharing' => (bool) $this->allow_sharing,
            'status' => $this->status,
            'published_at' => $this->published_at?->toIso8601String(),
            'view_count' => (int) $this->view_count,
            'like_count' => (int) $this->like_count,
            'comment_count' => (int) $this->comment_count,
            'share_count' => (int) $this->share_count,
            'save_count' => (int) $this->save_count,
            'is_liked' => $liked,
            'is_saved' => $saved,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($includePrivate || ($viewerId && $viewerId === (int) $this->user_id)) {
            $payload['rejection_reason'] = $this->rejection_reason;
        }

        if ($withComments) {
            $this->loadMissing(['comments.user']);
            $payload['comments'] = $this->comments->map(fn (BlogComment $c) => $c->toApiPayload())->values()->all();
        }

        return $payload;
    }
}
