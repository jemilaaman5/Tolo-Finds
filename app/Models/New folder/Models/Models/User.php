<?php

namespace App\Models;

use App\Support\MediaUrl;
use Illuminate\Auth\Authenticatable;
use Illuminate\Contracts\Auth\Authenticatable as AuthenticatableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class User extends Model implements AuthenticatableContract
{
    use Authenticatable;

    protected $fillable = [
        'email',
        'phone',
        'full_name',
        'nickname',
        'address',
        'occupation',
        'avatar_path',
        'avatar_emoji',
        'fayda_number',
        'pin_hash',
        'pin_set_at',
        'email_verified_at',
        'is_active',
        'role',
        'referral_code',
        'referred_by_user_id',
        'network_seen_at',
        'last_seen_at',
        'phone_verified_at',
        'identity_status',
        'identity_rejection_reason',
        'identity_verified_at',
        'address_region',
        'address_city',
        'address_woreda',
        'address_kebele',
        'address_house_number',
        'address_latitude',
        'address_longitude',
        'address_verified_at',
        'address_status',
    ];

    protected $casts = [
        'pin_set_at' => 'datetime',
        'email_verified_at' => 'datetime',
        'phone_verified_at' => 'datetime',
        'identity_verified_at' => 'datetime',
        'address_verified_at' => 'datetime',
        'is_active' => 'boolean',
        'network_seen_at' => 'datetime',
        'last_seen_at' => 'datetime',
        'address_latitude' => 'float',
        'address_longitude' => 'float',
    ];

    protected $hidden = [
        'pin_hash',
    ];

    public function apiTokens(): HasMany
    {
        return $this->hasMany(ApiToken::class);
    }

    public function serviceOrders(): HasMany
    {
        return $this->hasMany(ServiceOrder::class);
    }

    public function providerProfile(): HasOne
    {
        return $this->hasOne(ProviderProfile::class);
    }

    public function providerWallet(): HasOne
    {
        return $this->hasOne(ProviderWallet::class);
    }

    public function isProvider(): bool
    {
        return $this->role === 'provider';
    }

    public function displayName(): string
    {
        if (! empty($this->full_name)) {
            return trim($this->full_name);
        }
        if (! empty($this->nickname)) {
            return trim($this->nickname);
        }
        if (! empty($this->phone)) {
            return $this->phone;
        }
        if (! empty($this->email)) {
            $parts = explode('@', (string) $this->email);
            return $parts[0] ?: 'TOLO user';
        }

        return 'User #'.($this->id ?? '—');
    }

    public function hasPin(): bool
    {
        return ! empty($this->pin_hash);
    }

    public function toAuthPayload(): array
    {
        $this->loadMissing('providerProfile');

        $payload = [
            'id' => (int) $this->id,
            'email' => $this->email,
            'phone' => $this->phone,
            'full_name' => $this->full_name,
            'nickname' => $this->nickname,
            'address' => $this->address,
            'occupation' => $this->occupation,
            'avatar_url' => MediaUrl::public($this->avatar_path),
            'avatar_emoji' => $this->avatar_emoji,
            'fayda_number' => $this->fayda_number,
            'role' => $this->role ?? 'customer',
            'has_pin' => $this->hasPin(),
            'email_verified' => $this->email_verified_at !== null,
            'phone_verified' => $this->phone_verified_at !== null,
            'phone_verified_at' => $this->phone_verified_at?->toIso8601String(),
            'provider_profile' => $this->providerProfile?->toApiPayload(),
        ];

        try {
            if (($this->role ?? 'customer') !== 'provider') {
                $payload['customer_verification'] = app(
                    \App\Services\Customer\CustomerVerificationService::class
                )->payload($this);
            }
        } catch (\Throwable) {
            // Schema may not be migrated yet on older deploys.
        }

        return $payload;
    }

    public static function findOrCreateByPhone(string $phone): self
    {
        $user = static::query()->where('phone', $phone)->first();
        if ($user) {
            return $user;
        }

        $digits = preg_replace('/\D/', '', $phone);

        return static::query()->create([
            'email' => 'phone_'.$digits.'@tolo.local',
            'phone' => $phone,
        ]);
    }

    public static function findOrCreateByEmail(string $email): self
    {
        return static::query()->firstOrCreate(
            ['email' => strtolower(trim($email))],
            ['email' => strtolower(trim($email))]
        );
    }
}
