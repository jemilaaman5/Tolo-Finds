<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderCustomService extends Model
{
    protected $fillable = [
        'custom_service_id',
        'provider_user_id',
        'category_id',
        'subcategory_id',
        'name',
        'emoji',
        'description',
        'price_etb',
        'is_active',
    ];

    protected $casts = [
        'price_etb' => 'float',
        'is_active' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }
}
