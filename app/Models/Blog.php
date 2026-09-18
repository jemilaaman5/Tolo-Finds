<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Blog extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'blog_category_id',
        'author_id',
        'title',
        'slug',
        'excerpt',
        'content',
        'featured_image',
        'tags',
        'read_time',
        'views',
        'is_featured',
        'allow_comments',
        'published_at',
        'status',
    ];

    protected $casts = [
        'tags'           => 'array',
        'read_time'      => 'integer',
        'views'          => 'integer',
        'is_featured'    => 'boolean',
        'allow_comments' => 'boolean',
        'published_at'   => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->title);
            }
            if (empty($model->excerpt) && ! empty($model->content)) {
                $model->excerpt = Str::limit(strip_tags($model->content), 480);
            }
        });

        static::updating(function (self $model) {
            if ($model->isDirty('title') && empty($model->slug)) {
                $model->slug = Str::slug($model->title);
            }
        });
    }

    /* ---------------- Relationships ---------------- */

    public function category(): BelongsTo
    {
        return $this->belongsTo(BlogCategory::class, 'blog_category_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /* ---------------- Scopes ---------------- */

    public function scopePublished($query)
    {
        return $query->where('status', 'published')
                     ->whereNotNull('published_at')
                     ->where('published_at', '<=', now());
    }

    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    /* ---------------- Helpers ---------------- */

    public function incrementViews(): void
    {
        $this->increment('views');
    }

    /**
 * Shape this blog for the frontend (Inertia props).
 */
public function toFrontendArray(): array
{
    return [
        'id'             => $this->id,
        'slug'           => $this->slug,
        'title'          => $this->title,
        'excerpt'        => $this->excerpt ?? '',
        'featured_image' => $this->featured_image
            ? (str_starts_with($this->featured_image, 'http')
                ? $this->featured_image
                : asset('storage/' . $this->featured_image))
            : null,
        'date'           => $this->published_at?->toDateString(),
        'read_time'      => (int) $this->read_time,
        'category'       => $this->category?->name,
        'category_slug'  => $this->category?->slug,
        'views'          => (int) $this->views,
        'is_featured'    => (bool) $this->is_featured,
    ];
}
}