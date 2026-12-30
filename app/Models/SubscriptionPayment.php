<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionPayment extends Model
{
    protected $fillable = [
        'user_id',
        'subscription_id',
        'plan',
        'payment_method',
        'amount_etb',
        'status',
        'reference',
        'external_reference',
        'note',
    ];

    protected $casts = [
        'amount_etb' => 'float',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(ProviderSubscription::class, 'subscription_id');
    }
}
