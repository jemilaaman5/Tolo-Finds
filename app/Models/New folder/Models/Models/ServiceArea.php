<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceArea extends Model
{
    protected $fillable = [
        'city',
        'zone',
        'district',
        'center_lat',
        'center_lng',
        'radius_km',
        'is_active',
    ];

    protected $casts = [
        'center_lat' => 'float',
        'center_lng' => 'float',
        'radius_km' => 'float',
        'is_active' => 'boolean',
    ];
}
