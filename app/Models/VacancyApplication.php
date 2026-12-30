<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VacancyApplication extends Model
{
    use HasFactory;

    protected $table = 'vacancy_applications';

    protected $fillable = [
        'vacancy_id',
        'full_name',
        'email',
        'phone',
        'location',
        'current_role',
        'years_experience',
        'cover_letter',
        'cv_path',
        'portfolio_url',
        'linkedin_url',
        'status',
        'admin_notes',
        'reviewed_at',
        'reviewed_by',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'years_experience' => 'integer',
        'reviewed_at'      => 'datetime',
    ];

    protected $appends = ['reviewed_by_user'];

    // ---------- Relationships ----------

    public function vacancy(): BelongsTo
    {
        return $this->belongsTo(Vacancy::class, 'vacancy_id', 'id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'id');
    }

    // ---------- Accessors ----------

    public function getReviewedByUserAttribute(): ?User
    {
        return $this->relationLoaded('reviewedBy') ? $this->getRelation('reviewedBy') : null;
    }

    // ---------- Helpers ----------

    public function toAdminArray(): array
    {
        return [
            'id'               => $this->id,
            'vacancy_id'       => $this->vacancy_id,
            'vacancy_title'    => $this->vacancy?->title,
            'full_name'        => $this->full_name,
            'email'            => $this->email,
            'phone'            => $this->phone,
            'location'         => $this->location,
            'current_role'     => $this->current_role,
            'years_experience' => $this->years_experience,
            'cover_letter'     => $this->cover_letter,
            'cv_url'           => route('vacancy-applications.cv', $this->id),
            'portfolio_url'    => $this->portfolio_url,
            'linkedin_url'     => $this->linkedin_url,
            'status'           => $this->status,
            'admin_notes'      => $this->admin_notes,
            'reviewed_at'      => $this->reviewed_at?->toIso8601String(),
            'reviewed_by_user' => $this->reviewed_by_user ? [
                'id'   => $this->reviewed_by_user->id,
                'name' => $this->reviewed_by_user->full_name, 
            ] : null,
            'created_at'       => $this->created_at?->toIso8601String(),
        ];
    }
}