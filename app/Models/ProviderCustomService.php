<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProviderCustomService extends Model
{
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
        'price_etb' => 'float',
        'is_active' => 'boolean',
    ];

    /* ══════════════════════════════════════════════════════════════
       Relationships
       ══════════════════════════════════════════════════════════════ */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'category_id');
    }

    /* ══════════════════════════════════════════════════════════════
       Scopes
       ══════════════════════════════════════════════════════════════ */

    public function scopeOwnedBy($query, int $userId)
    {
        return $query->where('provider_user_id', $userId);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /* ══════════════════════════════════════════════════════════════
       Helpers
       ══════════════════════════════════════════════════════════════ */

    public static function generateCustomId(): string
    {
        do {
            $id = 'CS-' . strtoupper(Str::random(8));
        } while (self::where('custom_service_id', $id)->exists());

        return $id;
    }

    public function priceLabel(): string
    {
        return $this->price_etb !== null
            ? 'ETB ' . number_format((float) $this->price_etb, 0)
            : 'Contact for price';
    }

    /* ══════════════════════════════════════════════════════════════
       Payloads
       ══════════════════════════════════════════════════════════════ */

    /**
     * Payload for the provider's own dashboard (ServiceManagement pages).
     */
    public function toProviderArray(): array
    {
        return [
            'id'                => (int) $this->id,
            'custom_service_id' => $this->custom_service_id,
            'name'              => $this->name,
            'emoji'             => $this->emoji,
            'description'       => $this->description,
            'price_etb'         => $this->price_etb !== null ? (float) $this->price_etb : null,
            'price_label'       => $this->priceLabel(),
            'category_id'       => $this->category_id,
            'category_name'     => $this->category?->name,
            'subcategory_id'    => $this->subcategory_id,
            'is_active'         => (bool) $this->is_active,
            'created_at'        => $this->created_at?->toIso8601String(),
            'updated_at'        => $this->updated_at?->toIso8601String(),
        ];
    }

    /**
     * Payload for the public website (services/show page).
     * Includes provider contact info so visitors can call / WhatsApp.
     */
    public function toPublicArray(): array
    {
        $provider = $this->user;

        return [
            'id'                => (int) $this->id,
            'custom_service_id' => $this->custom_service_id,
            'name'              => $this->name,
            'emoji'             => $this->emoji,
            'description'       => $this->description,
            'price_etb'         => $this->price_etb !== null ? (float) $this->price_etb : null,
            'price_label'       => $this->priceLabel(),
            'category_id'       => $this->category_id,
            'category_name'     => $this->category?->name,
            'category_slug'     => $this->category?->slug
                ?? Str::slug((string) $this->category?->name),
            'is_active'         => (bool) $this->is_active,

            'provider' => $provider ? [
                'id'           => (int) $provider->id,
                'name'         => $provider->display_name,
                'phone'        => $provider->phone,
                'email'        => $provider->email,
                'avatar_url'   => $provider->avatar_path
                    ? url(Storage::disk('public')->url($provider->avatar_path))
                    : null,
                'avatar_emoji' => $provider->avatar_emoji,
            ] : null,
        ];
    }
}