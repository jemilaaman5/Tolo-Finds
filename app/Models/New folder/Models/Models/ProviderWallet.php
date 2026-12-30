<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderWallet extends Model
{
    protected $fillable = [
        'user_id',
        'balance_etb',
        'pending_withdrawal_etb',
    ];

    protected $casts = [
        'balance_etb' => 'float',
        'pending_withdrawal_etb' => 'float',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
