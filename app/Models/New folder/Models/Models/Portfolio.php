<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Portfolio extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'category',
        'subcategory',
        'description',
        'location',
        'completed_date',
        'price_min',
        'price_max',
        'price_label',
        'cover_path',
        'status',
        'rejection_reason',
        'is_verified_work',
        'customer_approved',
        'warranty_available',
        'view_count',
        'like_count',
        'comment_count',
        'save_count',
        'reviewed_at',
        'reviewed_by',
    ];

    protected $casts = [
        'completed_date' => 'date',
        'price_min' => 'float',
        'price_max' => 'float',
        'is_verified_work' => 'boolean',
        'customer_approved' => 'boolean',
        'warranty_available' => 'boolean',
        'view_count' => 'integer',
        'like_count' => 'integer',
        'comment_count' => 'integer',
        'save_count' => 'integer',
        'reviewed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(PortfolioMedia::class)->orderBy('sort_order');
    }

    public function likes(): HasMany
    {
        return $this->hasMany(PortfolioLike::class);
    }

    public function saves(): HasMany
    {
        return $this->hasMany(PortfolioSave::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(PortfolioComment::class)->orderByDesc('created_at');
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

    public function priceLabel(): string
    {
        if (filled($this->price_label)) {
            return $this->price_label;
        }
        if ($this->price_min !== null && $this->price_max !== null) {
            return 'ETB '.number_format((float) $this->price_min, 0).' - '.number_format((float) $this->price_max, 0);
        }
        if ($this->price_min !== null) {
            return 'Starting from ETB '.number_format((float) $this->price_min, 0);
        }

        return 'Contact for price';
    }

    /** @return array<string, mixed> */
    public function toApiPayload(?int $viewerId = null, bool $includePrivate = false): array
    {
        $media = ($this->relationLoaded('media') ? $this->media : $this->media()->get())
            ->map(fn (PortfolioMedia $m) => $m->toApiPayload())
            ->values()
            ->all();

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

        $isOwner = $viewerId && (int) $viewerId === (int) $this->user_id;

        $payload = [
            'id' => (int) $this->id,
            'user_id' => (int) $this->user_id,
            'provider_name' => $this->user?->displayName(),
            'provider_slug' => $this->user?->providerProfile?->slug,
            'title' => $this->title,
            'category' => $this->category,
            'subcategory' => $this->subcategory,
            'description' => $this->description,
            'location' => $this->location,
            'completed_date' => $this->completed_date?->toDateString(),
            'price_min' => $this->price_min !== null ? (float) $this->price_min : null,
            'price_max' => $this->price_max !== null ? (float) $this->price_max : null,
            'price_label' => $this->priceLabel(),
            'cover_url' => $this->publicUrl($this->cover_path),
            'media' => $media,
            'status' => $this->status,
            'is_verified_work' => (bool) $this->is_verified_work,
            'customer_approved' => (bool) $this->customer_approved,
            'warranty_available' => (bool) $this->warranty_available,
            'view_count' => (int) $this->view_count,
            'like_count' => (int) $this->like_count,
            'comment_count' => (int) $this->comment_count,
            'save_count' => (int) $this->save_count,
            'is_liked' => $liked,
            'is_saved' => $saved,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($includePrivate || $isOwner) {
            $payload['rejection_reason'] = $this->rejection_reason;
            $payload['reviewed_at'] = $this->reviewed_at?->toIso8601String();
            $payload['reviewed_by'] = $this->reviewed_by !== null ? (int) $this->reviewed_by : null;
        }

        return $payload;
    }
}
