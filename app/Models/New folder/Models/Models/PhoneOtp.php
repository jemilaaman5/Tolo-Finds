<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PhoneOtp extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'phone',
        'code_hash',
        'purpose',
        'expires_at',
        'used_at',
        'attempts',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'used_at' => 'datetime',
        'attempts' => 'integer',
    ];

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;
}
