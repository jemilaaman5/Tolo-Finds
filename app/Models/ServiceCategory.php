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

    /* ---------------- Helpers ---------------- */

    /**
     * Full public URL for the category image.
     *
     * DB stores:  service-categories/xxx.jpg
     * Disk:       storage/app/public/admin/service-categories/xxx.jpg
     * Public URL: /storage/admin/service-categories/xxx.jpg
     */
public function imageUrl(): ?string
{
    if (! $this->image) {
        return null;
    }

    if (str_starts_with($this->image, 'http')) {
        return $this->image;
    }

    return asset('storage/admin/' . $this->image);
}
    /* ---------------- Frontend Shape ---------------- */

    public function toFrontendArray(): array
    {
        return [
            'id'          => $this->id,
            'slug'        => $this->slug,
            'name'        => $this->name,
            'description' => $this->description ?? '',
            'image'       => $this->imageUrl(),
            'sort_order'  => (int) $this->sort_order,
            'status'      => (bool) $this->status,
        ];
    }

    public function toAdminArray(): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'slug'        => $this->slug,
            'description' => $this->description ?? '',
            'image'       => $this->image,
            'image_url'   => $this->imageUrl(),
            'sort_order'  => (int) $this->sort_order,
            'status'      => (bool) $this->status,
            'created_at'  => $this->created_at?->toIso8601String(),
        ];
    }
}