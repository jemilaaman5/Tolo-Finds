<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Advertisement extends Model
{
    protected $fillable = [
        'user_id', 'advertiser_role', 'ad_type', 'title', 'category',
        'description', 'cover_path', 'gallery_paths', 'video_path',
        'price_type', 'price', 'contact_person', 'phone', 'whatsapp', 'email',
        'region', 'city', 'sub_city', 'address', 'latitude', 'longitude',
        'duration_days', 'visibility', 'tags',
        'placement', 'boost_tier', 'sort_order',
        'action_buttons', 'booking_url', 'status', 'rejection_reason',
        'admin_notes', 'starts_at', 'ends_at', 'approved_at', 'reviewed_at',
        'reviewed_by', 'view_count', 'save_count', 'like_count',
        'comment_count', 'terms_accepted_at',
    ];

    protected $casts = [
        'gallery_paths'     => 'array',
        'tags'              => 'array',
        'action_buttons'    => 'array',
        'price'             => 'float',
        'latitude'          => 'float',
        'longitude'         => 'float',
        'duration_days'     => 'integer',
        'sort_order'        => 'integer',
        'view_count'        => 'integer',
        'save_count'        => 'integer',
        'like_count'        => 'integer',
        'comment_count'     => 'integer',
        'starts_at'         => 'datetime',
        'ends_at'           => 'datetime',
        'approved_at'       => 'datetime',
        'reviewed_at'       => 'datetime',
        'terms_accepted_at' => 'datetime',
    ];

    /* ════════════════════════════════════════════════
     |  Constants
     * ════════════════════════════════════════════════ */

    public const PLACEMENTS = [
        'home_top', 'home_bottom', 'sidebar', 'services_top', 'blog_top',
    ];

    public const BOOST_TIERS = [
        'standard', 'featured', 'premium', 'top_banner',
    ];

    public const AUDIENCES = [
        'everyone', 'customers', 'providers',
    ];

    public const STATUSES = [
        'draft', 'pending', 'approved', 'active', 'paused', 'rejected', 'expired',
    ];

    /* ════════════════════════════════════════════════
     |  Relationships
     * ════════════════════════════════════════════════ */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function reports(): HasMany
    {
        return $this->hasMany(AdvertisementReport::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(AdvertisementLike::class);
    }

    public function saves(): HasMany
    {
        return $this->hasMany(AdvertisementSave::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(AdvertisementComment::class);
    }

    /* ════════════════════════════════════════════════
     |  URL helpers
     * ════════════════════════════════════════════════ */

    public function publicUrl(?string $path): ?string
    {
        if (! $path) return null;
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) return $path;
        return url(Storage::disk('public')->url($path));
    }

    public function youtubeId(): ?string
    {
        $url = $this->video_path;
        if (! $url) return null;

        foreach ([
            '~youtu\.be/([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/watch\?[^#]*v=([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/embed/([A-Za-z0-9_\-]{11})~',
            '~youtube\.com/shorts/([A-Za-z0-9_\-]{11})~',
        ] as $p) {
            if (preg_match($p, $url, $m)) return $m[1];
        }
        return null;
    }

    public function priceLabel(): string
    {
        return match ($this->price_type) {
            'free'          => 'Free',
            'negotiable'    => 'Negotiable',
            'starting_from' => $this->price !== null
                ? 'From ETB '.number_format((float) $this->price, 0) : 'From',
            'fixed'         => $this->price !== null
                ? 'ETB '.number_format((float) $this->price, 0) : 'Fixed',
            default         => $this->price !== null
                ? 'ETB '.number_format((float) $this->price, 0) : '—',
        };
    }

    public function locationLabel(): string
    {
        return collect([$this->sub_city, $this->city, $this->region])
            ->filter(fn ($v) => filled($v))->implode(', ');
    }

    /* ════════════════════════════════════════════════
     |  Status helpers
     * ════════════════════════════════════════════════ */

    public function liveStatus(): string
    {
        $now = now();

        if (in_array($this->status, ['rejected', 'paused', 'draft', 'pending'], true)) {
            return $this->status;
        }

        if ($this->ends_at && $this->ends_at->isPast()) {
            return 'expired';
        }

        if ($this->starts_at && $this->starts_at->isFuture()) {
            return 'scheduled';
        }

        return 'running';
    }

    public function isPending(): bool   { return $this->status === 'pending'; }
    public function isApproved(): bool  { return in_array($this->status, ['approved', 'active'], true); }
    public function isRejected(): bool  { return $this->status === 'rejected'; }
    public function isExpired(): bool   { return $this->ends_at && $this->ends_at->isPast(); }
    public function isScheduled(): bool { return $this->starts_at && $this->starts_at->isFuture(); }

    /* ════════════════════════════════════════════════
     |  Query scopes
     * ════════════════════════════════════════════════ */

    public function scopeForPlacement(Builder $query, string $placement): Builder
    {
        return $query
            ->where('placement', $placement)
            ->whereIn('status', ['active', 'approved'])
            ->where(fn (Builder $q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn (Builder $q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', now()));
    }

    public function scopePriorityOrdered(Builder $query): Builder
    {
        return $query
            ->orderBy('sort_order')
            ->orderByRaw("FIELD(boost_tier, 'top_banner', 'premium', 'featured', 'standard')")
            ->orderByDesc('created_at');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', ['active', 'approved']);
    }

    public function scopePendingReview(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeForAudience(Builder $query, string $audience): Builder
    {
        $map = [
            'all'      => 'everyone',
            'user'     => 'customers',
            'customer' => 'customers',
            'provider' => 'providers',
        ];
        $value = $map[$audience] ?? $audience;

        return $query->where(function (Builder $q) use ($value) {
            $q->where('visibility', $value)->orWhere('visibility', 'everyone');
        });
    }

    /* ════════════════════════════════════════════════
     |  Moderation actions
     * ════════════════════════════════════════════════ */

    public function approve(int $reviewerId): void
    {
        $this->update([
            'status'           => 'approved',
            'approved_at'      => now(),
            'reviewed_at'      => now(),
            'reviewed_by'      => $reviewerId,
            'rejection_reason' => null,
        ]);
    }

    public function reject(int $reviewerId, string $reason): void
    {
        $this->update([
            'status'           => 'rejected',
            'reviewed_at'      => now(),
            'reviewed_by'      => $reviewerId,
            'rejection_reason' => $reason,
        ]);
    }

    public function pause(): void
    {
        $this->update(['status' => 'paused']);
    }

    public function resume(int $reviewerId): void
    {
        $this->update([
            'status'      => 'active',
            'reviewed_at' => now(),
            'reviewed_by' => $reviewerId,
        ]);
    }

    public function markExpired(): void
    {
        $this->update(['status' => 'expired']);
    }

    /* ════════════════════════════════════════════════
     |  Metrics
     * ════════════════════════════════════════════════ */

    public function recordImpression(): void
    {
        $this->increment('view_count');
    }

    /* ════════════════════════════════════════════════
     |  Payloads
     * ════════════════════════════════════════════════ */

    public function toAdminArray(): array
    {
        return [
            'id'               => (int) $this->id,
            'advertiser_name'  => $this->user?->display_name,
            'advertiser_role'  => $this->advertiser_role,
            'advertiser_email' => $this->user?->email,
            'advertiser_phone' => $this->user?->phone,

            'title'            => $this->title,
            'category'         => $this->category,
            'description'      => $this->description,
            'cover_url'        => $this->publicUrl($this->cover_path),
            'gallery_urls'     => collect($this->gallery_paths ?? [])
                ->map(fn ($p) => $this->publicUrl($p))
                ->filter()
                ->values()
                ->all(),
            'video_url'        => $this->publicUrl($this->video_path),
            'youtube_id'       => $this->youtubeId(),
            'booking_url'      => $this->booking_url,

            'price_label'      => $this->priceLabel(),
            'price_type'       => $this->price_type,
            'price'            => $this->price,

            'contact_person'   => $this->contact_person,
            'phone'            => $this->phone,
            'whatsapp'         => $this->whatsapp,
            'email'            => $this->email,

            'placement'        => $this->placement ?? 'home_top',
            'boost_tier'       => $this->boost_tier ?? 'standard',
            'target_audience'  => $this->visibility ?? 'everyone',
            'sort_order'       => (int) ($this->sort_order ?? 0),
            'tags'             => $this->tags ?? [],

            'location_label'   => $this->locationLabel(),
            'region'           => $this->region,
            'city'             => $this->city,
            'sub_city'         => $this->sub_city,
            'address'          => $this->address,

            'starts_at'        => $this->starts_at?->toIso8601String(),
            'ends_at'          => $this->ends_at?->toIso8601String(),
            'duration_days'    => $this->duration_days,

            'status'           => $this->status,
            'live_status'      => $this->liveStatus(),
            'is_active'        => $this->isApproved() && ! $this->isExpired(),
            'rejection_reason' => $this->rejection_reason,
            'admin_notes'      => $this->admin_notes,
            'approved_at'      => $this->approved_at?->toIso8601String(),
            'reviewed_at'      => $this->reviewed_at?->toIso8601String(),
            'reviewed_by_name' => $this->reviewer?->display_name,

            'impressions'      => (int) $this->view_count,
            'clicks'           => 0,
            'save_count'       => (int) $this->save_count,
            'like_count'       => (int) $this->like_count,
            'comment_count'    => (int) $this->comment_count,
            'report_count'     => $this->reports()->count(),

            'created_at'       => $this->created_at?->toIso8601String(),
            'updated_at'       => $this->updated_at?->toIso8601String(),
        ];
    }

    public function toFrontendArray(): array
    {
        return [
            'id'             => (int) $this->id,
            'title'          => $this->title,
            'category'       => $this->category,
            'description'    => $this->description,
            'cover_url'      => $this->publicUrl($this->cover_path),
            'video_url'      => $this->publicUrl($this->video_path),
            'youtube_id'     => $this->youtubeId(),
            'booking_url'    => $this->booking_url,
            'price_label'    => $this->priceLabel(),
            'placement'      => $this->placement,
            'boost_tier'     => $this->boost_tier,
            'location_label' => $this->locationLabel(),
            'advertiser'     => $this->user?->display_name,
        ];
    }
}