<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;

class AdminUser extends Authenticatable
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_active',
        'two_factor_enabled',
        'last_login_at',
        'last_login_ip',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_active' => 'boolean',
            'two_factor_enabled' => 'boolean',
            'last_login_at' => 'datetime',
        ];
    }

    public function roleLabel(): string
    {
        return match ($this->getAttribute('role') ?: 'super_admin') {
            'operations' => 'Operations Manager',
            'finance' => 'Finance Manager',
            'support' => 'Customer Support',
            'verification' => 'Verification Officer',
            'marketing' => 'Marketing Manager',
            'content' => 'Content Manager',
            'analytics' => 'Analytics Manager',
            default => 'Super Admin',
        };
    }

    public function displayName(): string
    {
        return $this->name ?: ($this->email ?: 'Admin');
    }
}
