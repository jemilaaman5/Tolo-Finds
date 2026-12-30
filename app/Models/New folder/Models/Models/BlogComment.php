<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BlogComment extends Model
{
    protected $fillable = ['blog_id', 'user_id', 'body'];

    public function blog(): BelongsTo
    {
        return $this->belongsTo(Blog::class);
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
            'blog_id' => (int) $this->blog_id,
            'user_id' => (int) $this->user_id,
            'author_name' => $this->user?->displayName() ?? 'User',
            'body' => $this->body,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
