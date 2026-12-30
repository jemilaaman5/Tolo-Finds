<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Advertisement extends Model
{
    protected $fillable = [
        'user_id',
        'advertiser_role',
        'ad_type',
        'title',
        'category',
        'description',
        'cover_path',
        'gallery_paths',
        'video_path',
        'price_type',
        'price',
        'contact_person',
        'phone',
        'whatsapp',
        'email',
        'region',
        'city',
        'sub_city',
        'address',
        'latitude',
        'longitude',
        'duration_days',
        'visibility',
        'tags',
        'boost_tier',
        'action_buttons',
        'booking_url',
        'status',
        'rejection_reason',
        'admin_notes',
        'starts_at',
        'ends_at',
        'approved_at',
        'reviewed_at',
        'reviewed_by',
        'view_count',
        'save_count',
        'like_count',
        'comment_count',
        'terms_accepted_at',
    ];

    protected $casts = [
        'gallery_paths' => 'array',
        'tags' => 'array',
        'action_buttons' => 'array',
        'price' => 'float',
        'latitude' => 'float',
        'longitude' => 'float',
        'duration_days' => 'integer',
        'view_count' => 'integer',
        'save_count' => 'integer',
        'like_count' => 'integer',
        'comment_count' => 'integer',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'approved_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'terms_accepted_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function saves(): HasMany
    {
        return $this->hasMany(AdvertisementSave::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(AdvertisementLike::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(AdvertisementComment::class)->orderByDesc('created_at');
    }

    public function reports(): HasMany
    {
        return $this->hasMany(AdvertisementReport::class);
    }

    public function isLive(): bool
    {
        if (! in_array($this->status, ['active', 'approved'], true)) {
            return false;
        }
        if ($this->ends_at && $this->ends_at->isPast()) {
            return false;
        }
        if ($this->starts_at && $this->starts_at->isFuture()) {
            return false;
        }

        return true;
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
    public function toApiPayload(?int $viewerId = null, bool $includePrivate = false): array
    {
        $gallery = collect($this->gallery_paths ?? [])
            ->map(fn ($p) => $this->publicUrl($p))
            ->filter()
            ->values()
            ->all();

        $saved = false;
        $liked = false;
        if ($viewerId) {
            try {
                $saved = $this->relationLoaded('saves')
                    ? $this->saves->contains('user_id', $viewerId)
                    : $this->saves()->where('user_id', $viewerId)->exists();
            } catch (\Throwable) {
                $saved = false;
            }
            try {
                $liked = $this->relationLoaded('likes')
                    ? $this->likes->contains('user_id', $viewerId)
                    : $this->likes()->where('user_id', $viewerId)->exists();
            } catch (\Throwable) {
                $liked = false;
            }
        }

        $buttons = collect($this->action_buttons ?? [])
            ->filter(fn ($b) => in_array($b, ['call', 'chat', 'whatsapp', 'booking'], true))
            ->values()
            ->all();
        if ($buttons === []) {
            $buttons = ['call', 'whatsapp', 'booking'];
        }

        $payload = [
            'id' => (int) $this->id,
            'user_id' => (int) $this->user_id,
            'advertiser_role' => $this->advertiser_role,
            'ad_type' => $this->ad_type,
            'title' => $this->title,
            'category' => $this->category,
            'description' => $this->description,
            'cover_url' => $this->publicUrl($this->cover_path),
            'gallery_urls' => $gallery,
            'video_url' => $this->publicUrl($this->video_path),
            'price_type' => $this->price_type,
            'price' => $this->price !== null ? (float) $this->price : null,
            'price_label' => $this->priceLabel(),
            'contact_person' => $this->contact_person,
            'phone' => $this->phone,
            'whatsapp' => $this->whatsapp,
            'email' => $this->email,
            'region' => $this->region,
            'city' => $this->city,
            'sub_city' => $this->sub_city,
            'address' => $this->address,
            'latitude' => $this->latitude !== null ? (float) $this->latitude : null,
            'longitude' => $this->longitude !== null ? (float) $this->longitude : null,
            'location_label' => $this->locationLabel(),
            'duration_days' => (int) $this->duration_days,
            'visibility' => $this->visibility,
            'tags' => $this->tags ?? [],
            'boost_tier' => $this->boost_tier,
            'action_buttons' => $buttons,
            'booking_url' => $this->booking_url,
            'status' => $this->status,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'view_count' => (int) $this->view_count,
            'save_count' => (int) $this->save_count,
            'like_count' => (int) ($this->like_count ?? 0),
            'comment_count' => (int) ($this->comment_count ?? 0),
            'is_saved' => $saved,
            'is_liked' => $liked,
            'is_featured' => in_array($this->boost_tier, ['featured', 'premium', 'top_banner'], true),
            'advertiser_name' => $this->user?->displayName(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($includePrivate || ($viewerId && $viewerId === $this->user_id)) {
            $payload['rejection_reason'] = $this->rejection_reason;
            $payload['admin_notes'] = $this->admin_notes;
            $payload['approved_at'] = $this->approved_at?->toIso8601String();
            $payload['reviewed_at'] = $this->reviewed_at?->toIso8601String();
            $payload['terms_accepted_at'] = $this->terms_accepted_at?->toIso8601String();
        }

        return $payload;
    }

    public function priceLabel(): string
    {
        return match ($this->price_type) {
            'free' => 'Free',
            'negotiable' => 'Negotiable',
            'starting_from' => $this->price !== null
                ? 'Starting from ETB '.number_format((float) $this->price, 0)
                : 'Starting from',
            'fixed' => $this->price !== null
                ? 'ETB '.number_format((float) $this->price, 0)
                : 'Fixed price',
            default => $this->price !== null
                ? 'ETB '.number_format((float) $this->price, 0)
                : 'Contact for price',
        };
    }

    public function locationLabel(): string
    {
        return collect([$this->sub_city, $this->city, $this->region])
            ->filter(fn ($v) => filled($v))
            ->implode(', ');
    }
}
