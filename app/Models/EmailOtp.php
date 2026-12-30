<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

class EmailOtp extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'email',
        'code_hash',
        'purpose',
        'expires_at',
        'used_at',
        'attempts',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'used_at'    => 'datetime',
        'attempts'   => 'integer',
    ];

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    public const MAX_ATTEMPTS = 5;

    public function isValid(): bool
    {
        return is_null($this->used_at)
            && $this->expires_at
            && $this->expires_at->isFuture()
            && $this->attempts < self::MAX_ATTEMPTS;
    }

    public function matches(string $plain): bool
    {
        return Hash::check($plain, $this->code_hash);
    }
}