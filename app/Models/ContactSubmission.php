<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContactSubmission extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'company',
        'subject',
        'message',
        'status',
        'is_read',
        'replied_at',
        'assigned_to',
        'priority',
        'notes',
    ];

    protected $casts = [
        'is_read'    => 'boolean',
        'replied_at' => 'datetime',
    ];

    /* ---------------- Relationships ---------------- */

    public function assignedUser(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /* ---------------- Scopes ---------------- */

    public function scopeNew($query)
    {
        return $query->where('status', 'new');
    }

    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }

    /* ---------------- Helpers ---------------- */

    public function markAsRead(): void
    {
        if (! $this->is_read) {
            $this->update([
                'is_read' => true,
                'status'  => $this->status === 'new' ? 'read' : $this->status,
            ]);
        }
    }

    public function markAsReplied(): void
    {
        $this->update([
            'status'     => 'replied',
            'is_read'    => true,
            'replied_at' => now(),
        ]);
    }

    public function toAdminArray(): array
    {
        return [
            'id'            => $this->id,
            'name'          => $this->name,
            'email'         => $this->email,
            'phone'         => $this->phone,
            'company'       => $this->company,
            'subject'       => $this->subject,
            'message'       => $this->message,
            'status'        => $this->status,
            'is_read'       => (bool) $this->is_read,
            'priority'      => $this->priority ?? 'normal',
            'notes'         => $this->notes,
            'assigned_to'   => $this->assigned_to,
            'assigned_user' => $this->assignedUser?->only(['id', 'name']),
            'replied_at'    => $this->replied_at?->toIso8601String(),
            'created_at'    => $this->created_at?->toIso8601String(),
            'updated_at'    => $this->updated_at?->toIso8601String(),
        ];
    }
}