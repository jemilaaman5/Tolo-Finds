<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Advertisement extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'title', 'slug', 'description', 'image', 'video_url', 'link_url', 'cta_text',
        'placement', 'target_audience',
        'starts_at', 'ends_at',
        'sort_order', 'is_active', 'impressions', 'clicks', 'created_by',
    ];

    protected $casts = [
        'starts_at'  => 'date',
        'ends_at'    => 'date',
        'is_active'  => 'boolean',
        'sort_order' => 'integer',
        'impressions'=> 'integer',
        'clicks'     => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->title);
            }
        });
    }

    /* ---------------- Relationships ---------------- */

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /* ---------------- Scopes ---------------- */

    public function scopeActive($query)
    {
        return $query->where('is_active', true)
            ->where(function ($q) {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', now());
            })
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
            });
    }

    public function scopeForPlacement($query, string $placement)
    {
        return $query->where('placement', $placement);
    }

    public function scopeForAudience($query, string $audience)
    {
        return $query->whereIn('target_audience', ['all', $audience]);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderByDesc('created_at');
    }

    /* ---------------- Helpers ---------------- */

    public function imageUrl(): ?string
    {
        if (! $this->image) {
            return null;
        }

        return str_starts_with($this->image, 'http')
            ? $this->image
            : asset('storage/' . $this->image);
    }

    public function recordImpression(): void
    {
        $this->increment('impressions');
    }

    public function recordClick(): void
    {
        $this->increment('clicks');
    }

    /* ---------------- Frontend shape ---------------- */

    public function toFrontendArray(): array
    {
        return [
            'id'          => $this->id,
            'title'       => $this->title,
            'slug'        => $this->slug,
            'description' => $this->description ?? '',
            'image'       => $this->imageUrl(),
            'video_url'   => $this->video_url,
            'link_url'    => $this->link_url,
            'cta_text'    => $this->cta_text,
            'placement'   => $this->placement,
        ];
    }

    public function toAdminArray(): array
    {
        return [
            'id'              => $this->id,
            'title'           => $this->title,
            'slug'            => $this->slug,
            'description'     => $this->description ?? '',
            'image'           => $this->image,
            'image_url'       => $this->imageUrl(),
            'video_url'       => $this->video_url,
            'link_url'        => $this->link_url,
            'cta_text'        => $this->cta_text,
            'placement'       => $this->placement,
            'target_audience' => $this->target_audience,
            'starts_at'       => $this->starts_at?->toDateString(),
            'ends_at'         => $this->ends_at?->toDateString(),
            'sort_order'      => $this->sort_order,
            'is_active'       => (bool) $this->is_active,
            'impressions'     => $this->impressions,
            'clicks'          => $this->clicks,
            'creator'         => $this->creator?->only(['id', 'name']),
            'created_at'      => $this->created_at?->toIso8601String(),
        ];
    }
}