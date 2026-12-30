<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Blog extends Model
{
    use HasFactory;


    protected $fillable = [
        'user_id',
        'author_role',
        'title',
        'category',
        'cover_path',
        'gallery_paths',
        'short_description',
        'content',
        'tags',
        'visibility',
        'allow_comments',
        'allow_likes',
        'allow_sharing',
        'status',
        'rejection_reason',
        'published_at',
        'view_count',
        'like_count',
        'comment_count',
        'share_count',
        'save_count',
    ];

    protected $casts = [
        'gallery_paths'  => 'array',
        'tags'           => 'array',
        'allow_comments' => 'boolean',
        'allow_likes'    => 'boolean',
        'allow_sharing'  => 'boolean',
        'published_at'   => 'datetime',
        'view_count'     => 'integer',
        'like_count'     => 'integer',
        'comment_count'  => 'integer',
        'share_count'    => 'integer',
        'save_count'     => 'integer',
    ];

    /* ---------------- Relationships ---------------- */

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /* ---------------- Scopes ---------------- */

    public function scopePublished($query)
    {
        return $query->where('status', 'published')
                     ->whereNotNull('published_at')
                     ->where('published_at', '<=', now());
    }

    public function scopeForCategorySlug($query, string $slug)
    {
        return $query->whereRaw(
            "LOWER(REPLACE(TRIM(category), ' ', '-')) = ?",
            [strtolower($slug)]
        );
    }

    /* ---------------- Helpers ---------------- */

    public function coverUrl(): ?string
    {
        if (! $this->cover_path) {
            return null;
        }

        return str_starts_with($this->cover_path, 'http')
            ? $this->cover_path
            : asset('storage/' . $this->cover_path);
    }

    public function galleryUrls(): array
    {
        return array_map(
            fn ($p) => str_starts_with($p, 'http') ? $p : asset('storage/' . $p),
            $this->gallery_paths ?? []
        );
    }

    public function slug(): string
    {
        return Str::slug($this->title) . '-' . $this->id;
    }

    public function categorySlug(): string
    {
        return Str::slug((string) $this->category);
    }

    protected function estimateReadTime(): int
    {
        $words = str_word_count(strip_tags((string) $this->content));
        return max(1, (int) ceil($words / 200));
    }

    /* ---------------- Frontend shapes ---------------- */

    public function toFrontendArray(): array
    {
        return [
            'id'             => $this->id,
            'slug'           => $this->slug(),
            'title'          => $this->title,
            'excerpt'        => $this->short_description ?? '',
            'featured_image' => $this->coverUrl(),
            'date'           => $this->published_at?->toDateString(),
            'read_time'      => $this->estimateReadTime(),
            'category'       => $this->category,
            'category_slug'  => $this->categorySlug(),
            'views'          => (int) $this->view_count,
            'is_featured'    => false,
            'author' => $this->author
    ? ['id' => $this->author->id, 'name' => $this->author->display_name]
    : null,
        ];
    }

    public function toDetailArray(): array
    {
        return [
            'id'             => $this->id,
            'slug'           => $this->slug(),
            'title'          => $this->title,
            'excerpt'        => $this->short_description ?? '',
            'content'        => $this->content ?? '',
            'featured_image' => $this->coverUrl(),
            'gallery'        => $this->galleryUrls(),
            'date'           => $this->published_at?->toDateString(),
            'read_time'      => $this->estimateReadTime(),
            'views'          => (int) $this->view_count,
            'likes'          => (int) $this->like_count,
            'comments'       => (int) $this->comment_count,
            'category'       => $this->category,
            'category_slug'  => $this->categorySlug(),
            'tags'           => $this->tags ?? [],
            'author'         => $this->author
                ? ['id' => $this->author->id, 'name' => $this->author->name]
                : null,
            'allow_comments' => (bool) $this->allow_comments,
            'allow_likes'    => (bool) $this->allow_likes,
            'allow_sharing'  => (bool) $this->allow_sharing,
        ];
    }

    /**
 * Admin / BlogManagement payload.
 * Only uses columns that actually exist on the blogs table.
 */
public function toAdminArray(): array
{
    return [
        'id'               => (int) $this->id,
        'title'            => $this->title,
        'slug'             => $this->slug(),
        'category'         => $this->category,
        'category_slug'    => $this->categorySlug(),
        'short_description'=> $this->short_description,
        'excerpt'          => $this->short_description,   // alias for old UI
        'content'          => $this->content,
        'cover_url'        => $this->coverUrl(),
        'featured_image'   => $this->coverUrl(),          // alias for old UI
        'gallery_urls'     => $this->galleryUrls(),
        'video_url'        => null,
        'tags'             => $this->tags ?? [],
        'visibility'       => $this->visibility,
        'author_id'        => (int) $this->user_id,
        'author_name'      => $this->author?->display_name,
        'author_role'      => $this->author_role,
        'allow_comments'   => (bool) $this->allow_comments,
        'allow_likes'      => (bool) $this->allow_likes,
        'allow_sharing'    => (bool) $this->allow_sharing,
        'status'           => $this->status,
        'rejection_reason' => $this->rejection_reason,
        'published_at'     => $this->published_at?->toIso8601String(),
        'date'             => $this->published_at?->toDateString(),
        'read_time'        => $this->estimateReadTime(),
        'view_count'       => (int) $this->view_count,
        'views'            => (int) $this->view_count,
        'like_count'       => (int) $this->like_count,
        'comment_count'    => (int) $this->comment_count,
        'share_count'      => (int) $this->share_count,
        'save_count'       => (int) $this->save_count,
        'is_featured'      => false,
        'created_at'       => $this->created_at?->toIso8601String(),
        'updated_at'       => $this->updated_at?->toIso8601String(),
    ];
}
}