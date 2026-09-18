<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Partner extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'logo',
        'website_url',
        'description',
        'partnership_type',
        'since_date',
        'is_featured',
        'sort_order',
        'status',
    ];

    protected $casts = [
        'since_date'  => 'date',
        'is_featured' => 'boolean',
        'status'      => 'boolean',
        'sort_order'  => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
        });

        static::updating(function (self $model) {
            if ($model->isDirty('name') && empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
        });
    }

    /* ---------------- Scopes ---------------- */

    public function scopeActive($query)
    {
        return $query->where('status', true);
    }

    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    /* ---------------- Frontend Shape ---------------- */

    public function toFrontendArray(): array
    {
        return [
            'id'               => $this->id,
            'slug'             => $this->slug,
            'name'             => $this->name,
            'logo_url'         => $this->logo
                ? (str_starts_with($this->logo, 'http')
                    ? $this->logo
                    : asset('storage/' . $this->logo))
                : null,
            'website_url'      => $this->website_url,
            'description'      => $this->description ?? '',
            'partnership_type' => $this->partnership_type,
            'is_featured'      => (bool) $this->is_featured,
        ];
    }
}