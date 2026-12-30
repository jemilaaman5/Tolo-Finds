<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderPackage extends Model
{
    protected $fillable = [
        'package_id',
        'provider_user_id',
        'category_id',
        'title',
        'description',
        'price_etb',
        'included_service_ids',
        'is_active',
    ];

    protected $casts = [
        'price_etb' => 'float',
        'included_service_ids' => 'array',
        'is_active' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }
}
