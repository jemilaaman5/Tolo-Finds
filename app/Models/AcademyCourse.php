<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AcademyCourse extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'description',
        'video_url',
        'document_url',
        'has_exam',
        'is_published',
        'enrollment_count',
    ];

    protected $casts = [
        'has_exam' => 'boolean',
        'is_published' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (AcademyCourse $c) {
            if (empty($c->slug)) {
                $c->slug = Str::slug($c->title).'-'.Str::lower(Str::random(4));
            }
        });
    }
}
