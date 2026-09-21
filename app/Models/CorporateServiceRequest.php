<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CorporateServiceRequest extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'corporate_service_requests';
    protected $primaryKey = 'request_id';

    protected $fillable = [
        'request_code',
        'corporate_client_id',
        'service_id',
        'service_title_snapshot',
        'price_snapshot',
        'price_type_snapshot',
        'service_description',
        'service_category',
        'priority',
        'location',
        'preferred_date',
        'requested_at',
        'estimated_cost',
        'status',
        'admin_notes',
        'rejection_reason',
        'created_by',
        'assigned_to',
        'reviewed_by',
        'submitted_at',
        'reviewed_at',
        'completed_at',
    ];

    protected $casts = [
        'preferred_date' => 'date',
        'requested_at'   => 'datetime',
        'submitted_at'   => 'datetime',
        'reviewed_at'    => 'datetime',
        'completed_at'   => 'datetime',
        'price_snapshot' => 'decimal:2',
        'estimated_cost' => 'decimal:2',
    ];

    /**
     * UI-facing aliases — avoid FK-vs-relation name collisions in JSON.
     */
    protected $appends = [
        'created_by_user',
        'assigned_to_user',
        'reviewed_by_user',
    ];

    // ---------- Relationships ----------

    public function corporateClient(): BelongsTo
    {
        return $this->belongsTo(CorporateClient::class, 'corporate_client_id', 'id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id', 'id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by', 'id');
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to', 'id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'id');
    }

    // ---------- Accessors (UI aliases) ----------

    public function getCreatedByUserAttribute(): ?User
    {
        return $this->relationLoaded('createdBy') ? $this->getRelation('createdBy') : null;
    }

    public function getAssignedToUserAttribute(): ?User
    {
        return $this->relationLoaded('assignedTo') ? $this->getRelation('assignedTo') : null;
    }

    public function getReviewedByUserAttribute(): ?User
    {
        return $this->relationLoaded('reviewedBy') ? $this->getRelation('reviewedBy') : null;
    }

    // ---------- Scopes ----------

    public function scopeStatus($query, string $status)
    {
        return $query->where('status', $status);
    }

    public function scopePriority($query, string $priority)
    {
        return $query->where('priority', $priority);
    }

    public function scopeForClient($query, int $clientId)
    {
        return $query->where('corporate_client_id', $clientId);
    }

    public function scopeOpen($query)
    {
        return $query->whereIn('status', ['submitted', 'in_review', 'approved']);
    }

    // ---------- Helpers ----------

    /**
     * Generate the next request code like CSR-00001.
     */
    public static function nextCode(): string
    {
        $last = static::withTrashed()->max('request_id') ?? 0;
        return 'CSR-' . str_pad((string) ($last + 1), 5, '0', STR_PAD_LEFT);
    }

    /**
     * Whether the request can be cancelled by the client.
     */
    public function isCancellable(): bool
    {
        return in_array($this->status, ['draft', 'submitted'], true);
    }

    /**
     * Whether the request is still open for admin action.
     */
    public function isOpen(): bool
    {
        return in_array($this->status, ['submitted', 'in_review'], true);
    }

    /**
     * Shape for client-facing pages.
     */
    public function toSelfArray(): array
    {
        return [
            'request_id'          => $this->request_id,
            'request_code'        => $this->request_code,
            'service_id'          => $this->service_id,
            'service_title'       => $this->service_title_snapshot,
            'price_snapshot'      => (float) $this->price_snapshot,
            'price_type_snapshot' => $this->price_type_snapshot,
            'service_description' => $this->service_description,
            'service_category'    => $this->service_category,
            'priority'            => $this->priority,
            'location'            => $this->location,
            'preferred_date'      => $this->preferred_date?->toDateString(),
            'requested_at'        => $this->requested_at?->toIso8601String(),
            'estimated_cost'      => (float) $this->estimated_cost,
            'status'              => $this->status,
            'rejection_reason'    => $this->rejection_reason,
            'submitted_at'        => $this->submitted_at?->toIso8601String(),
            'reviewed_at'         => $this->reviewed_at?->toIso8601String(),
            'completed_at'        => $this->completed_at?->toIso8601String(),
            'service'             => $this->service ? $this->service->only([
                'id', 'title', 'slug', 'featured_image',
            ]) : null,
        ];
    }

    /**
     * Shape for admin management pages.
     */
    public function toAdminArray(): array
    {
        return array_merge($this->toSelfArray(), [
            'admin_notes' => $this->admin_notes,
            'client' => $this->corporateClient ? [
                'id'            => $this->corporateClient->id,
                'company_name'  => $this->corporateClient->company_name,
                'contact_name'  => $this->corporateClient->contact_name,
                'contact_email' => $this->corporateClient->contact_email,
                'contact_phone' => $this->corporateClient->contact_phone,
                'logo_url'      => $this->corporateClient->logo
                    ? asset('storage/' . $this->corporateClient->logo)
                    : null,
            ] : null,
            'created_by_user'  => $this->created_by_user?->only(['id', 'name']),
            'assigned_to_user' => $this->assigned_to_user?->only(['id', 'name']),
            'reviewed_by_user' => $this->reviewed_by_user?->only(['id', 'name']),
            'created_at'       => $this->created_at?->toIso8601String(),
        ]);
    }
}