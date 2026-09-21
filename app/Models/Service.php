<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Relations\HasMany;

/* Inside the class, next to category(): */


class Service extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'service_category_id',
        'title',
        'slug',
        'description',
        'featured_image',
        'gallery',
        'price',
        'price_type',
        'features',
        'technologies',
        'is_featured',
        'sort_order',
        'status',
    ];

    protected $casts = [
        'gallery'      => 'array',
        'features'     => 'array',
        'technologies' => 'array',
        'price'        => 'decimal:2',
        'is_featured'  => 'boolean',
        'status'       => 'boolean',
        'sort_order'   => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->title);
            }
        });

        static::updating(function (self $model) {
            if ($model->isDirty('title')) {
                $model->slug = Str::slug($model->title);
            }
        });
    }

    /* ---------------- Relationships ---------------- */

    public function providers(): HasMany
{
    return $this->hasMany(Provider::class);
}

public function activeProviders(): HasMany
{
    return $this->providers()->where('status', 'approved');
}

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'service_category_id');
    }

    /* ---------------- Scopes ---------------- */

    public function scopeActive($query)
    {
        return $query->where('status', true);
    }

    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('title');
    }

    /* ---------------- Helpers ---------------- */

    public function featuredImageUrl(): ?string
    {
        if (! $this->featured_image) {
            return null;
        }

        return str_starts_with($this->featured_image, 'http')
            ? $this->featured_image
            : asset('storage/' . $this->featured_image);
    }

    /**
     * Shape for public/frontend pages.
     */
    public function toFrontendArray(): array
    {
        return [
            'id'             => $this->id,
            'slug'           => $this->slug,
            'title'          => $this->title,
            'description'    => $this->description ?? '',
            'featured_image' => $this->featuredImageUrl(),
            'price'          => $this->price !== null ? (float) $this->price : null,
            'price_type'     => $this->price_type,
            'features'       => $this->features ?? [],
            'technologies'   => $this->technologies ?? [],
            'is_featured'    => (bool) $this->is_featured,
        ];
    }

    /**
     * Shape for admin management pages.
     */
    public function toAdminArray(): array
    {
        return [
            'id'                 => $this->id,
            'title'              => $this->title,
            'slug'               => $this->slug,
            'description'        => $this->description ?? '',
            'featured_image'     => $this->featured_image,
            'featured_image_url' => $this->featuredImageUrl(),
            'gallery'            => $this->gallery ?? [],
            'service_category_id'=> $this->service_category_id,
            'category'           => $this->category?->only(['id', 'name']),
            'price'              => $this->price !== null ? (float) $this->price : null,
            'price_type'         => $this->price_type,
            'features'           => $this->features ?? [],
            'technologies'       => $this->technologies ?? [],
            'is_featured'        => (bool) $this->is_featured,
            'sort_order'         => (int) $this->sort_order,
            'status'             => (bool) $this->status,
            'created_at'         => $this->created_at?->toIso8601String(),
        ];
    }
}