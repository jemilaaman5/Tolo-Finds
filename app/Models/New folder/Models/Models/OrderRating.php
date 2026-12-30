<?php

namespace App\Models;

use App\Support\MediaUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderRating extends Model
{
    protected $fillable = [
        'order_id',
        'user_id',
        'provider_user_id',
        'rating',
        'review',
        'moderation_status',
        'is_flagged',
        'admin_reply',
        'has_photos',
        'before_photo_path',
        'after_photo_path',
    ];

    protected $casts = [
        'rating' => 'integer',
        'has_photos' => 'boolean',
        'is_flagged' => 'boolean',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(ServiceOrder::class, 'order_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function providerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'provider_user_id');
    }

    public function toPublicPayload(): array
    {
        $customer = $this->user;
        $identityVerified = false;
        try {
            if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'identity_status')) {
                $identityVerified = ($customer?->identity_status ?? 'none') === 'approved';
            }
        } catch (\Throwable) {
            $identityVerified = false;
        }

        return [
            'id' => (int) $this->id,
            'rating' => (int) $this->rating,
            'review' => $this->review,
            'customer_name' => $customer?->displayName() ?? 'Customer',
            'customer_avatar_url' => MediaUrl::public($customer?->avatar_path),
            'customer_avatar_emoji' => $customer?->avatar_emoji,
            'customer_identity_verified' => $identityVerified,
            'has_photos' => (bool) $this->has_photos,
            'before_photo_url' => MediaUrl::public($this->before_photo_path),
            'after_photo_url' => MediaUrl::public($this->after_photo_path),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
