<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdvertisementComment extends Model
{
    protected $fillable = [
        'advertisement_id',
        'user_id',
        'body',
    ];

    public function advertisement(): BelongsTo
    {
        return $this->belongsTo(Advertisement::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function toApiPayload(): array
    {
        return [
            'id'               => (int) $this->id,
            'advertisement_id' => (int) $this->advertisement_id,
            'user_id'          => (int) $this->user_id,
            'author_name'      => $this->user?->display_name ?? 'User',
            'body'             => $this->body,
            'created_at'       => $this->created_at?->toIso8601String(),
        ];
    }
}