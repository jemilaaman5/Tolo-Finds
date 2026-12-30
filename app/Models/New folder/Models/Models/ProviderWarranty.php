<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderWarranty extends Model
{
    public const TYPE_SERVICE = 'service';

    public const TYPE_MONEY_BACK = 'money_back';

    public const TYPE_PARTS = 'parts';

    public const STATUS_NONE = 'none';

    public const STATUS_DRAFT = 'draft';

    public const STATUS_PENDING_REVIEW = 'pending_review';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'user_id',
        'type',
        'status',
        'coverage_description',
        'duration_months',
        'period_key',
        'id_document_type',
        'id_document_path',
        'signature_path',
        'terms_accepted_at',
        'fee_amount_etb',
        'payment_method',
        'payment_reference',
        'payment_status',
        'rejection_reason',
        'approved_at',
        'approved_by',
    ];

    protected $casts = [
        'terms_accepted_at' => 'datetime',
        'approved_at' => 'datetime',
        'fee_amount_etb' => 'float',
        'duration_months' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isApproved(): bool
    {
        return $this->status === self::STATUS_APPROVED;
    }
}
