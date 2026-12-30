<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class PortfolioMedia extends Model
{
    protected $fillable = [
        'portfolio_id',
        'media_type',
        'media_path',
        'thumbnail_path',
        'caption',
        'label',
        'duration_seconds',
        'sort_order',
    ];

    protected $casts = [
        'duration_seconds' => 'integer',
        'sort_order' => 'integer',
    ];

    public function portfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class);
    }

    public function publicUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return url(Storage::disk('public')->url($path));
    }

    /** @return array<string, mixed> */
    public function toApiPayload(): array
    {
        return [
            'id' => (int) $this->id,
            'portfolio_id' => (int) $this->portfolio_id,
            'media_type' => $this->media_type,
            'media_url' => $this->publicUrl($this->media_path),
            'thumbnail_url' => $this->publicUrl($this->thumbnail_path) ?? ($this->media_type === 'image' ? $this->publicUrl($this->media_path) : null),
            'caption' => $this->caption,
            'label' => $this->label,
            'duration_seconds' => $this->duration_seconds !== null ? (int) $this->duration_seconds : null,
            'sort_order' => (int) $this->sort_order,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
