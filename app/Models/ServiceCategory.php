<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ServiceCategory extends Model
{
    use HasFactory;

    protected $fillable = [
        'parent_id',
        'name',
        'slug',
        'icon',
        'emoji',
        'description',
        'sort_order',
        'is_visible',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_visible' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
        });

        static::updating(function (self $model) {
            if ($model->isDirty('name') && empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
        });

        static::saved(function () {
            cache()->forget('service_categories.shared');
        });

        static::deleted(function () {
            cache()->forget('service_categories.shared');
        });
    }

    /* ══════════════════════════════════════════════════════════════
       Relationships
       ══════════════════════════════════════════════════════════════ */

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * Provider-owned services that belong to this category.
     * FK: provider_custom_services.category_id → service_categories.id
     */
    public function providerServices(): HasMany
    {
        return $this->hasMany(ProviderCustomService::class, 'category_id', 'id');
    }

    /* ══════════════════════════════════════════════════════════════
       Scopes
       ══════════════════════════════════════════════════════════════ */

    public function scopeActive($query)
    {
        return $query->where('is_visible', true);
    }

    public function scopeVisible($query)
    {
        return $query->where('is_visible', true);
    }

    public function scopeRoot($query)
    {
        return $query->whereNull('parent_id');
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    /* ══════════════════════════════════════════════════════════════
       Helpers
       ══════════════════════════════════════════════════════════════ */

    public function iconUrl(): ?string
    {
        if (! $this->icon) {
            return null;
        }

        return str_starts_with($this->icon, 'http')
            ? $this->icon
            : asset('storage/' . $this->icon);
    }

    /* ══════════════════════════════════════════════════════════════
       Frontend shape (public site)
       ══════════════════════════════════════════════════════════════ */

    public function toFrontendArray(): array
    {
        return [
            'id'            => $this->id,
            'slug'          => $this->slug,
            'name'          => $this->name,
            'icon'          => $this->iconUrl(),
            'emoji'         => $this->emoji,
            'description'   => $this->description ?? '',
            'parent_id'     => $this->parent_id,
            'sort_order'    => (int) $this->sort_order,
            'service_count' => $this->providerServices()
                ->where('is_active', true)
                ->count(),
        ];
    }

    /* ══════════════════════════════════════════════════════════════
       Admin shape
       ══════════════════════════════════════════════════════════════ */

    public function toAdminArray(): array
    {
        return [
            'id'          => $this->id,
            'parent_id'   => $this->parent_id,
            'parent'      => $this->parent?->only(['id', 'name']),
            'name'        => $this->name,
            'slug'        => $this->slug,
            'icon'        => $this->icon,
            'icon_url'    => $this->iconUrl(),
            'emoji'       => $this->emoji,
            'description' => $this->description ?? '',
            'sort_order'  => (int) $this->sort_order,
            'is_visible'  => (bool) $this->is_visible,
            'created_at'  => $this->created_at?->toIso8601String(),
        ];
    }
}