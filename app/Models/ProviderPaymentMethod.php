<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderPaymentMethod extends Model
{
    use HasFactory;

    protected $fillable = [
        'provider_id',
        'method',
        'account_name',
        'account_number',
        'bank_name',
        'tin_number',
        'is_primary',
        'is_verified',
        'verified_at',
    ];

    protected $casts = [
        'is_primary'  => 'boolean',
        'is_verified' => 'boolean',
        'verified_at' => 'datetime',
    ];

    /* ─────────── Relationships ─────────── */

    public function provider(): BelongsTo
    {
        return $this->belongsTo(Provider::class);
    }

    /* ─────────── Scopes ─────────── */

    public function scopePrimary($query)
    {
        return $query->where('is_primary', true);
    }

    public function scopeVerified($query)
    {
        return $query->where('is_verified', true);
    }

    /* ─────────── Helpers ─────────── */

    public function isBank(): bool
    {
        return $this->method === 'bank';
    }

    public function isMobileMoney(): bool
    {
        return in_array($this->method, ['telebirr', 'cbebirr', 'mpesa'], true);
    }

    public function methodLabel(): string
    {
        return match ($this->method) {
            'telebirr' => 'Telebirr',
            'cbebirr'  => 'CBE Birr',
            'mpesa'    => 'M-Pesa',
            'bank'     => 'Bank Account',
            default    => ucfirst($this->method),
        };
    }
}