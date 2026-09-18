<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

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
            if ($model->isDirty('title') && empty($model->slug)) {
                $model->slug = Str::slug($model->title);
            }
        });
    }

    /* ---------------- Relationships ---------------- */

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

    /**
 * Shape a service for the frontend.
 */
public function toFrontendArray(): array
{
    return [
        'id'             => $this->id,
        'slug'           => $this->slug,
        'title'          => $this->title,
        'description'    => $this->description ?? '',
        'featured_image' => $this->featured_image
            ? (str_starts_with($this->featured_image, 'http')
                ? $this->featured_image
                : asset('storage/' . $this->featured_image))
            : null,
        'price'          => $this->price !== null ? (float) $this->price : null,
        'price_type'     => $this->price_type,
        'features'       => $this->features ?? [],
        'technologies'   => $this->technologies ?? [],
        'is_featured'    => (bool) $this->is_featured,
    ];
}
}