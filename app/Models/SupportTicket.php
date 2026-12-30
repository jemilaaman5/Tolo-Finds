<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class SupportTicket extends Model
{
    protected $fillable = [
        'ticket_no',
        'user_id',
        'subject',
        'body',
        'priority',
        'status',
        'assigned_admin_id',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /* ─────────── Relations ─────────── */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_admin_id');
    }

    /* ─────────── Scopes ─────────── */

    public function scopeOpen($q)     { return $q->where('status', 'open'); }
    public function scopePending($q)  { return $q->where('status', 'pending'); }
    public function scopeResolved($q) { return $q->where('status', 'resolved'); }
    public function scopeClosed($q)   { return $q->where('status', 'closed'); }

    /* ─────────── Helpers ─────────── */

    public static function generateTicketNo(): string
    {
        do {
            $no = 'TKT-' . now()->format('ymd') . '-' . strtoupper(Str::random(5));
        } while (self::where('ticket_no', $no)->exists());

        return $no;
    }

    public function isOpen(): bool
    {
        return in_array($this->status, ['open', 'pending'], true);
    }

    public function canBeEditedBy(User $user): bool
    {
        return $this->user_id === $user->id && $this->isOpen();
    }
}