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
    ];

    protected $casts = [
        'is_read'    => 'boolean',
        'replied_at' => 'datetime',
    ];

    /* ---------------- Scopes ---------------- */

    public function scopeNew($query)
    {
        return $query->where('status', 'new');
    }

    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    /* ---------------- Helpers ---------------- */

    public function markAsRead(): void
    {
        $this->update([
            'is_read' => true,
            'status'  => $this->status === 'new' ? 'read' : $this->status,
        ]);
    }

    public function markAsReplied(): void
    {
        $this->update([
            'status'     => 'replied',
            'is_read'    => true,
            'replied_at' => now(),
        ]);
    }
}