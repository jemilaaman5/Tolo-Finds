<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vacancy extends Model
{
    protected $fillable = [
        'title', 'slug', 'department', 'location', 'type', 'experience_level',
        'salary_range', 'short_description', 'description',
        'responsibilities', 'requirements', 'benefits',
        'apply_email', 'status', 'posted_at', 'expires_at',
    ];

    protected $casts = [
        'responsibilities' => 'array',
        'requirements'     => 'array',
        'benefits'         => 'array',
        'posted_at'        => 'datetime',
        'expires_at'       => 'datetime',
    ];

    public function applications(): HasMany
    {
        return $this->hasMany(VacancyApplication::class);
    }

    public function scopePublished($q)
    {
        return $q->where('status', 'published')
            ->whereNotNull('posted_at')
            ->where('posted_at', '<=', now())
            ->where(fn ($w) => $w->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }

    public function isPublished(): bool
    {
        return $this->status === 'published'
            && $this->posted_at
            && $this->posted_at <= now()
            && (! $this->expires_at || $this->expires_at > now());
    }

    public function isOpen(): bool
    {
        return $this->isPublished();
    }

    public function toPublicArray(): array
    {
        return [
            'id'                => $this->id,
            'title'             => $this->title,
            'slug'              => $this->slug,
            'department'        => $this->department,
            'location'          => $this->location,
            'type'              => $this->type,
            'experience_level'  => $this->experience_level,
            'short_description' => $this->short_description,
            'posted_at'         => $this->posted_at?->toIso8601String(),
            'is_open'           => $this->isOpen(),
        ];
    }

    public function toDetailArray(): array
    {
        return array_merge($this->toPublicArray(), [
            'salary_range'     => $this->salary_range,
            'description'      => $this->description,
            'responsibilities' => $this->responsibilities ?? [],
            'requirements'     => $this->requirements ?? [],
            'benefits'         => $this->benefits ?? [],
            'expires_at'       => $this->expires_at?->toIso8601String(),
            'apply_email'      => $this->apply_email,
        ]);
    }
}