<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortfolioComment extends Model
{
    protected $fillable = [
        'portfolio_id',
        'user_id',
        'body',
        'rating',
    ];

    protected $casts = [
        'rating' => 'integer',
    ];

    public function portfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return array<string, mixed> */
    public function toApiPayload(): array
    {
        return [
            'id' => (int) $this->id,
            'portfolio_id' => (int) $this->portfolio_id,
            'user_id' => (int) $this->user_id,
            'author_name' => $this->user?->displayName() ?? 'User',
            'body' => $this->body,
            'rating' => $this->rating !== null ? (int) $this->rating : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
