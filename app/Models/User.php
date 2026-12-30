<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use Notifiable;
    use HasRoles;

    protected $fillable = [
        'email', 'phone', 'full_name', 'nickname',
        'address', 'occupation', 'avatar_path', 'avatar_emoji',
        'fayda_number', 'pin_hash', 'pin_set_at',
        'email_verified_at', 'phone_verified_at',
        'is_active', 'role', 'referral_code', 'referred_by_user_id',
        'network_seen_at', 'last_seen_at',
        'identity_status', 'identity_rejection_reason', 'identity_verified_at',
        'address_region', 'address_city', 'address_woreda', 'address_kebele',
        'address_house_number', 'address_latitude', 'address_longitude',
        'address_verified_at', 'address_status',
    ];

    protected $hidden = [
        'pin_hash',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at'    => 'datetime',
        'phone_verified_at'    => 'datetime',
        'pin_set_at'           => 'datetime',
        'identity_verified_at' => 'datetime',
        'address_verified_at'  => 'datetime',
        'network_seen_at'      => 'datetime',
        'last_seen_at'         => 'datetime',
        'is_active'            => 'boolean',
        'address_latitude'     => 'decimal:7',
        'address_longitude'    => 'decimal:7',
    ];

    public function getAuthPassword()
    {
        return $this->pin_hash;
    }

    /**
     * Public-facing name.
     * Priority: full_name → nickname → email prefix → "User".
     */
    public function getDisplayNameAttribute(): string
    {
        if (! empty($this->attributes['full_name'])) {
            return $this->attributes['full_name'];
        }
        if (! empty($this->attributes['nickname'])) {
            return $this->attributes['nickname'];
        }
        if (! empty($this->attributes['email'])) {
            return strstr($this->attributes['email'], '@', true) ?: 'User';
        }
        return 'User';
    }

    /** Convenience method for related models. */
    public function displayName(): string
    {
        return $this->display_name;
    }

    public static function generateReferralCode(): string
    {
        do {
            $code = strtoupper(Str::random(8));
        } while (self::where('referral_code', $code)->exists());

        return $code;
    }

    public static function firstOrCreateFromEmail(string $email, ?string $referralCode = null): self
    {
        $user = self::where('email', $email)->first();
        if ($user) {
            return $user;
        }

        $referredBy = $referralCode
            ? self::where('referral_code', $referralCode)->value('id')
            : null;

        return self::create([
            'email'               => $email,
            'role'                => 'customer',
            'is_active'           => true,
            'referral_code'       => self::generateReferralCode(),
            'referred_by_user_id' => $referredBy,
            'identity_status'     => 'none',
            'address_status'      => 'none',
        ]);
    }

    /* ════════════════════════════════════════════════
     |  Relationships
     * ════════════════════════════════════════════════ */

    public function blogs(): HasMany
    {
        return $this->hasMany(Blog::class, 'author_id');
    }

    public function providerProfile(): HasOne
    {
        return $this->hasOne(ProviderProfile::class, 'user_id');
    }

    public function providerDocuments(): HasMany
    {
        return $this->hasMany(ProviderDocument::class, 'user_id');
    }

    public function customerDocuments(): HasMany
    {
        return $this->hasMany(CustomerDocument::class, 'user_id');
    }

    /* ════════════════════════════════════════════════
     |  Role helpers
     * ════════════════════════════════════════════════ */

    public function isProvider(): bool
    {
        return $this->hasRole('provider') && $this->providerProfile !== null;
    }

    public function hasApprovedProviderProfile(): bool
    {
        return $this->providerProfile?->kyc_status === 'approved';
    }

    /* ════════════════════════════════════════════════
 |  Wallet relations
 * ════════════════════════════════════════════════ */

public function providerWallet(): HasOne
{
    return $this->hasOne(\App\Models\ProviderWallet::class, 'user_id');
}

public function walletTransactions(): HasMany
{
    return $this->hasMany(\App\Models\WalletTransaction::class, 'user_id');
}
}