<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class ServiceCategory extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'image',
        'sort_order',
        'status',
    ];

    protected $casts = [
        'status'     => 'boolean',
        'sort_order' => 'integer',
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

        // Cascade soft-delete to services
        static::deleting(function (self $model) {
            if ($model->isForceDeleting()) {
                $model->services()->forceDelete();
            } else {
                $model->services()->delete();
            }
        });

        static::restoring(function (self $model) {
            $model->services()->onlyTrashed()->restore();
        });
    }

    /* ---------------- Relationships ---------------- */

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }

    /* ---------------- Scopes ---------------- */

    public function scopeActive($query)
    {
        return $query->where('status', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    /* ---------------- Frontend Shape ---------------- */

    /**
     * Shape this category for the frontend (Inertia props).
     */
    public function toFrontendArray(): array
    {
        return [
            'id'          => $this->id,
            'slug'        => $this->slug,
            'name'        => $this->name,
            'description' => $this->description ?? '',
            'image_url'   => $this->image
                ? (str_starts_with($this->image, 'http')
                    ? $this->image
                    : asset('storage/' . $this->image))
                : null,
        ];
    }
}