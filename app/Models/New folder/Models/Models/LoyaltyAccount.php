<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LoyaltyAccount extends Model
{
    protected $fillable = [
        'user_id',
        'role',
        'points_balance',
        'lifetime_points',
        'is_featured',
        'featured_until',
        'subscription_discount_pct',
    ];

    protected $casts = [
        'points_balance' => 'integer',
        'lifetime_points' => 'integer',
        'is_featured' => 'boolean',
        'featured_until' => 'datetime',
        'subscription_discount_pct' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
