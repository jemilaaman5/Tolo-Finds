<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmergencyIncident extends Model
{
    protected $fillable = [
        'type',
        'reporter_user_id',
        'order_id',
        'status',
        'priority',
        'summary',
        'notes',
    ];

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_user_id');
    }
}
