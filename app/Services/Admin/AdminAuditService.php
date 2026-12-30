<?php

namespace App\Services\Admin;

use App\Models\AdminAuditLog;
use App\Models\AdminUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class AdminAuditService
{
    public function log(
        ?AdminUser $admin,
        string $action,
        string $module,
        ?string $targetType = null,
        ?string $targetId = null,
        string $result = 'success',
        array $meta = [],
        ?Request $request = null,
    ): void {
        if (! Schema::hasTable('admin_audit_logs')) {
            return;
        }

        try {
            AdminAuditLog::query()->create([
                'admin_user_id' => $admin?->id,
                'admin_name' => $admin?->name,
                'action' => $action,
                'module' => $module,
                'target_type' => $targetType,
                'target_id' => $targetId,
                'ip_address' => $request?->ip(),
                'user_agent' => substr((string) $request?->userAgent(), 0, 255),
                'result' => $result,
                'meta' => $meta ?: null,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            // non-fatal
        }
    }
}
