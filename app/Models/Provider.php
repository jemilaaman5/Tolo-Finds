<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Provider extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'status',
        'rejection_reason',
        'submitted_at',
        'approved_at',
        'reviewed_by',

        // Identity
        'id_type',
        'id_number',
        'date_of_birth',
        'gender',
        'address_line',
        'sub_city',
        'woreda',
        'city',

        // Service
        'service_id',
        'years_of_experience',
        'bio',
        'languages_spoken',
        'tools_available',
        'travel_ready',

        // Pricing
        'pricing_model',
        'hourly_rate',
        'minimum_job_price',

        // Service area & availability
        'service_radius_km',
        'working_days',
        'working_hours_start',
        'working_hours_end',
        'accepts_instant_bookings',
        'max_jobs_per_day',

        // Consents
        'accepted_terms_at',
        'accepted_privacy_at',
        'accepted_guidelines_at',
        'accepted_commission_at',
        'accepted_wallet_threshold_at',
        'background_check_consent_at',
    ];

    protected $casts = [
        'languages_spoken'              => 'array',
        'working_days'                  => 'array',
        'tools_available'               => 'boolean',
        'travel_ready'                  => 'boolean',
        'accepts_instant_bookings'      => 'boolean',
        'service_radius_km'             => 'integer',
        'max_jobs_per_day'              => 'integer',
        'hourly_rate'                   => 'integer',
        'minimum_job_price'             => 'integer',
        'date_of_birth'                 => 'date',
        'submitted_at'                  => 'datetime',
        'approved_at'                   => 'datetime',
        'accepted_terms_at'             => 'datetime',
        'accepted_privacy_at'           => 'datetime',
        'accepted_guidelines_at'        => 'datetime',
        'accepted_commission_at'        => 'datetime',
        'accepted_wallet_threshold_at'  => 'datetime',
        'background_check_consent_at'   => 'datetime',
    ];

    /* ─────────── Relationships ─────────── */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ProviderDocument::class);
    }

    public function paymentMethods(): HasMany
    {
        return $this->hasMany(ProviderPaymentMethod::class);
    }

    public function primaryPaymentMethod(): HasOne
    {
        return $this->hasOne(ProviderPaymentMethod::class)->where('is_primary', true);
    }

    /* ─────────── Scopes ─────────── */

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopePending($query)
    {
        return $query->whereIn('status', ['pending', 'under_review']);
    }

    public function scopeForService($query, int $serviceId)
    {
        return $query->where('service_id', $serviceId);
    }

    public function scopeInArea($query, string $subCity, ?string $woreda = null)
    {
        $query->where('sub_city', $subCity);
        if ($woreda) {
            $query->where('woreda', $woreda);
        }
        return $query;
    }

    /* ─────────── Helpers ─────────── */

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isPending(): bool
    {
        return in_array($this->status, ['pending', 'under_review'], true);
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isSuspended(): bool
    {
        return $this->status === 'suspended';
    }

    /**
     * Provider's category via their single service.
     */
    public function category(): ?ServiceCategory
    {
        return $this->service?->category;
    }

    /**
     * Effective price for this provider.
     * Provider's own price wins; otherwise falls back to the catalog default.
     */
    public function effectivePrice(): array
    {
        if ($this->pricing_model === 'hourly' && $this->hourly_rate !== null) {
            return ['price' => (float) $this->hourly_rate, 'price_type' => 'hourly', 'source' => 'provider'];
        }

        if ($this->pricing_model === 'per-job' && $this->minimum_job_price !== null) {
            return ['price' => (float) $this->minimum_job_price, 'price_type' => 'per-job', 'source' => 'provider'];
        }

        if ($this->pricing_model === 'quote') {
            return ['price' => null, 'price_type' => 'quote', 'source' => 'provider'];
        }

        return [
            'price'      => $this->service?->price !== null ? (float) $this->service->price : null,
            'price_type' => $this->service?->price_type,
            'source'     => 'catalog',
        ];
    }

    /**
     * Whether the provider's profile is complete enough to submit for review.
     */
    public function isReadyForSubmission(): bool
    {
        return ! empty($this->id_type)
            && ! empty($this->id_number)
            && ! empty($this->date_of_birth)
            && ! empty($this->sub_city)
            && ! empty($this->woreda)
            && ! empty($this->service_id)
            && ! empty($this->years_of_experience)
            && ! empty($this->bio)
            && ! empty($this->pricing_model)
            && ! empty($this->paymentMethods()->where('is_primary', true)->first())
            && ! empty($this->accepted_terms_at)
            && ! empty($this->accepted_privacy_at)
            && ! empty($this->accepted_guidelines_at);
    }
}