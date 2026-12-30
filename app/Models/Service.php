<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Service extends Model
{
    use HasFactory;

    // ❌ No SoftDeletes — table has no deleted_at

    protected $table = 'provider_custom_services';

    protected $primaryKey = 'id';

    protected $fillable = [
        'custom_service_id',
        'provider_user_id',
        'category_id',
        'subcategory_id',
        'name',
        'emoji',
        'description',
        'price_etb',
        'is_active',
    ];

    protected $casts = [
        'price_etb' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    /* ---------------- Relationships ---------------- */

    public function provider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'category_id', 'slug');
    }

    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'subcategory_id', 'slug');
    }

    /* ---------------- Scopes ---------------- */

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        // No sort_order column — order by newest.
        return $query->orderByDesc('created_at');
    }

    /* ---------------- Helpers ---------------- */

    public function slug(): string
    {
        return $this->custom_service_id ?: (Str::slug($this->name) . '-' . $this->id);
    }

    public function imageUrl(): ?string
    {
        // No image column — return null. Add one to DB if you need it.
        return null;
    }

    /* ---------------- Frontend shape ---------------- */

    public function toFrontendArray(): array
    {
        return [
            'id'           => $this->id,
            'slug'         => $this->slug(),
            'title'        => $this->name,
            'name'         => $this->name,
            'emoji'        => $this->emoji,
            'description'  => $this->description ?? '',
            'price'        => (float) $this->price_etb,
            'price_etb'    => (float) $this->price_etb,
            'price_type'   => 'fixed',
            'category_id'  => $this->category_id,
            'category_slug'=> $this->category_id,
            'subcategory_id' => $this->subcategory_id,
            'provider_id'  => $this->provider_user_id,
            'is_featured'  => false,
            'is_active'    => (bool) $this->is_active,
        ];
    }

    /* ---------------- Admin shape ---------------- */

    public function toAdminArray(): array
    {
        return [
            'id'                => $this->id,
            'custom_service_id' => $this->custom_service_id,
            'provider_user_id'  => $this->provider_user_id,
            'provider'          => $this->provider?->only(['id', 'name']),
            'category_id'       => $this->category_id,
            'category'          => $this->category?->only(['id', 'name', 'slug']),
            'subcategory_id'    => $this->subcategory_id,
            'subcategory'       => $this->subcategory?->only(['id', 'name', 'slug']),
            'name'              => $this->name,
            'emoji'             => $this->emoji,
            'description'       => $this->description ?? '',
            'price_etb'         => (float) $this->price_etb,
            'is_active'         => (bool) $this->is_active,
            'created_at'        => $this->created_at?->toIso8601String(),
        ];
    }
}