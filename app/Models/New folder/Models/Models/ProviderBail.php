<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProviderBail extends Model
{
    public const TYPE_NONE = 'none';

    public const TYPE_PERSONAL = 'personal';

    public const TYPE_MONEY = 'money';

    public const STATUS_NONE = 'none';

    public const STATUS_DRAFT = 'draft';

    public const STATUS_PENDING_PAYMENT = 'pending_payment';

    public const STATUS_PENDING_REVIEW = 'pending_review';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_RELEASED = 'released';

    protected $fillable = [
        'user_id',
        'type',
        'status',
        'guarantor_name',
        'guarantor_phone',
        'guarantor_relationship',
        'guarantor_address',
        'guarantor_national_id',
        'id_document_type',
        'id_document_path',
        'guarantor_photo_path',
        'signature_path',
        'terms_accepted_at',
        'accuracy_confirmed_at',
        'responsibility_accepted_at',
        'signed_at',
        'amount_etb',
        'payment_method',
        'payment_reference',
        'payment_status',
        'rejection_reason',
        'approved_at',
        'approved_by',
        'released_at',
    ];

    protected $casts = [
        'amount_etb' => 'float',
        'terms_accepted_at' => 'datetime',
        'accuracy_confirmed_at' => 'datetime',
        'responsibility_accepted_at' => 'datetime',
        'signed_at' => 'datetime',
        'approved_at' => 'datetime',
        'released_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_APPROVED
            && in_array($this->type, [self::TYPE_PERSONAL, self::TYPE_MONEY], true);
    }
}
