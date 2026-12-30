<?php

namespace App\Models;

use App\Support\MediaUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Schema;

class ServiceOrder extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'service_item_id',
        'issue_size',
        'service_name',
        'category_title',
        'category_emoji',
        'status',
        'address',
        'notes',
        'before_photo_path',
        'provider_completion_photo_path',
        'latitude',
        'longitude',
        'location_label',
        'is_live_location',
        'preferred_at',
        'provider_id',
        'provider_name',
        'provider_phone',
        'provider_user_id',
        'price_etb',
        'top_up_paid',
        'completion_ad_seen',
        'deleted_at',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'is_live_location' => 'boolean',
        'preferred_at' => 'datetime',
        'price_etb' => 'float',
        'top_up_paid' => 'boolean',
        'completion_ad_seen' => 'boolean',
        'deleted_at' => 'datetime',
    ];

    public static function supportsSoftTrash(): bool
    {
        return Schema::hasColumn('service_orders', 'deleted_at');
    }

    public static function queryActive()
    {
        $query = static::query();

        if (static::supportsSoftTrash()) {
            $query->whereNull('deleted_at');
        }

        return $query;
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }

    public function providerUser(): BelongsTo
    {
        return $this->provider();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(OrderStatusLog::class, 'order_id');
    }

    public function providerDeclines(): HasMany
    {
        return $this->hasMany(OrderProviderDecline::class, 'order_id');
    }

    public function rating(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(OrderRating::class, 'order_id');
    }

    protected function isCustomerRated(): bool
    {
        if ($this->relationLoaded('rating')) {
            return $this->rating !== null;
        }

        if ($this->status !== 'completed') {
            return false;
        }

        if (! Schema::hasTable('order_ratings')) {
            return false;
        }

        return $this->rating()->exists();
    }

    public function issueSizeLabel(): ?string
    {
        return match ($this->issue_size) {
            'light' => 'Light',
            'medium' => 'Medium',
            'heavy' => 'Heavy',
            default => null,
        };
    }

    public function toApiPayload(): array
    {
        $providerLat = null;
        $providerLng = null;
        if ($this->provider_user_id) {
            $this->loadMissing('provider.providerProfile');
            $pp = $this->provider?->providerProfile;
            $providerLat = $pp?->latitude !== null ? (float) $pp->latitude : null;
            $providerLng = $pp?->longitude !== null ? (float) $pp->longitude : null;
        }

        return [
            'id' => $this->id,
            'service_item_id' => $this->service_item_id,
            'issue_size' => $this->issue_size,
            'issue_size_label' => $this->issueSizeLabel(),
            'service_name' => $this->service_name,
            'category_title' => $this->category_title,
            'category_emoji' => $this->category_emoji,
            'status' => $this->status,
            'address' => $this->address,
            'notes' => $this->notes,
            'before_photo_url' => MediaUrl::public($this->before_photo_path),
            'provider_completion_photo_url' => Schema::hasColumn('service_orders', 'provider_completion_photo_path')
                ? MediaUrl::public($this->provider_completion_photo_path ?? null)
                : null,
            'latitude' => $this->latitude !== null ? (float) $this->latitude : null,
            'longitude' => $this->longitude !== null ? (float) $this->longitude : null,
            'location_label' => $this->location_label,
            'is_live_location' => (bool) $this->is_live_location,
            'preferred_at' => $this->preferred_at?->toIso8601String(),
            'provider_id' => $this->provider_id,
            'provider_name' => $this->provider_name,
            'provider_phone' => $this->provider_phone,
            'provider_user_id' => $this->provider_user_id,
            'provider_latitude' => $providerLat,
            'provider_longitude' => $providerLng,
            'price_etb' => (float) $this->price_etb,
            'top_up_paid' => (bool) $this->top_up_paid,
            'completion_ad_seen' => (bool) $this->completion_ad_seen,
            'customer_rated' => $this->isCustomerRated(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
