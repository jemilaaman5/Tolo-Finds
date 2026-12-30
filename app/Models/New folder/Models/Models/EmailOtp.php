<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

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
        'used_at' => 'datetime',
        'attempts' => 'integer',
    ];

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;
}
