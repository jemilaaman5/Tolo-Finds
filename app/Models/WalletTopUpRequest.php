<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WalletTopUpRequest extends Model
{
    use HasFactory;

    protected $table = 'wallet_top_up_requests';

    protected $fillable = [
        'user_id',
        'role',
        'amount_etb',
        'payment_method',
        'transaction_reference',
        'sender_phone',
        'sender_name',
        'receipt_url',
        'status',
        'admin_notes',
        'approved_by',
        'approved_at',
    ];

    protected $casts = [
        'amount_etb' => 'float',
        'approved_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(AdminUser::class, 'approved_by');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeRole(Builder $query, string $role): Builder
    {
        return $query->where('role', $role);
    }

    public function getReceiptFullUrlAttribute(): ?string
    {
        if (empty($this->receipt_url)) {
            return null;
        }

        if (str_starts_with($this->receipt_url, 'http://') || str_starts_with($this->receipt_url, 'https://')) {
            return $this->receipt_url;
        }

        return url($this->receipt_url);
    }

    public function methodLabel(): string
    {
        return match (strtolower($this->payment_method)) {
            'telebirr' => 'Telebirr',
            'mpesa' => 'M-Pesa',
            'localbank', 'bank' => 'Local Bank (CBE)',
            default => ucfirst($this->payment_method),
        };
    }
}
