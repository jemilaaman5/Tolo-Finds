<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CorporateClient extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'company_name', 'legal_name', 'tin_number', 'business_license_no',
        'industry', 'company_size', 'established_year', 'website',
        'contact_name', 'contact_title', 'contact_email', 'contact_phone', 'contact_alt_phone',
        'address_line', 'city', 'sub_city', 'woreda', 'country',
        'billing_email', 'billing_phone', 'billing_address',
        'preferred_payment', 'bank_name', 'bank_account_name', 'bank_account_number',
        'license_document', 'tin_document', 'logo',
        'status', 'rejection_reason', 'admin_notes', 'reviewed_by',
        'submitted_at', 'approved_at', 'rejected_at',
    ];

    protected $casts = [
        'established_year' => 'integer',
        'submitted_at'     => 'datetime',
        'approved_at'      => 'datetime',
        'rejected_at'      => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function toAdminArray(): array
    {
        return [
            'id'                  => $this->id,
            'user_id'             => $this->user_id,
            'company_name'        => $this->company_name,
            'legal_name'          => $this->legal_name,
            'tin_number'          => $this->tin_number,
            'business_license_no' => $this->business_license_no,
            'industry'            => $this->industry,
            'company_size'        => $this->company_size,
            'established_year'    => $this->established_year,
            'website'             => $this->website,

            'contact_name'        => $this->contact_name,
            'contact_title'       => $this->contact_title,
            'contact_email'       => $this->contact_email,
            'contact_phone'       => $this->contact_phone,
            'contact_alt_phone'   => $this->contact_alt_phone,

            'address_line'        => $this->address_line,
            'city'                => $this->city,
            'sub_city'            => $this->sub_city,
            'woreda'              => $this->woreda,
            'country'             => $this->country,

            'billing_email'       => $this->billing_email,
            'billing_phone'       => $this->billing_phone,
            'billing_address'     => $this->billing_address,
            'preferred_payment'   => $this->preferred_payment,
            'bank_name'           => $this->bank_name,
            'bank_account_name'   => $this->bank_account_name,
            'bank_account_number' => $this->bank_account_number,

            'has_license_doc'     => (bool) $this->license_document,
            'has_tin_doc'         => (bool) $this->tin_document,
            'logo_url'            => $this->logo ? asset('storage/' . $this->logo) : null,

            // ADDED THE DOCUMENT URLs HERE
            'license_doc_url'     => $this->license_document 
                ? route('client-management.corporate.document', ['client' => $this->id, 'type' => 'license']) 
                : null,
            'tin_doc_url'         => $this->tin_document 
                ? route('client-management.corporate.document', ['client' => $this->id, 'type' => 'tin']) 
                : null,

            'status'              => $this->status,
            'rejection_reason'    => $this->rejection_reason,
            'admin_notes'         => $this->admin_notes,
            'reviewer'            => $this->reviewer?->only(['id', 'name']),
            'submitted_at'        => $this->submitted_at?->toIso8601String(),
            'approved_at'         => $this->approved_at?->toIso8601String(),
            'rejected_at'         => $this->rejected_at?->toIso8601String(),
            'created_at'          => $this->created_at?->toIso8601String(),
        ];
    }

    public function toSelfArray(): array
    {
        return [
            'id'                  => $this->id,
            'company_name'        => $this->company_name,
            'legal_name'          => $this->legal_name,
            'tin_number'          => $this->tin_number,
            'business_license_no' => $this->business_license_no,
            'industry'            => $this->industry,
            'company_size'        => $this->company_size,
            'established_year'    => $this->established_year,
            'website'             => $this->website,
            'contact_name'        => $this->contact_name,
            'contact_title'       => $this->contact_title,
            'contact_email'       => $this->contact_email,
            'contact_phone'       => $this->contact_phone,
            'contact_alt_phone'   => $this->contact_alt_phone,
            'address_line'        => $this->address_line,
            'city'                => $this->city,
            'sub_city'            => $this->sub_city,
            'woreda'              => $this->woreda,
            'country'             => $this->country,
            'status'              => $this->status,
            'rejection_reason'    => $this->rejection_reason,
            'submitted_at'        => $this->submitted_at?->toIso8601String(),
            'approved_at'         => $this->approved_at?->toIso8601String(),
        ];
    }
}