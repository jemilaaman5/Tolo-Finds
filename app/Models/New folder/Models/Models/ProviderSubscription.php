<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderSubscription extends Model
{
    protected $fillable = [
        'user_id',
        'plan',
        'status',
        'amount_etb',
        'starts_at',
        'ends_at',
    ];

    protected $casts = [
        'amount_etb' => 'float',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
