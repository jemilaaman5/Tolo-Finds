<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ProviderDocument extends Model
{
    use HasFactory;

    protected $table = 'provider_documents';

    protected $fillable = [
        'user_id',
        'type',
        'file_path',
        'status',
        'notes',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    protected $appends = [
        'original_name',
        'mime_type',
        'size_bytes',
        'size_for_humans',
        'url',
        'is_image',
        'is_pdf',
    ];

    /* ════════════════════════════════════════════════
     |  Relationships
     * ════════════════════════════════════════════════ */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /* ════════════════════════════════════════════════
     |  File helpers
     * ════════════════════════════════════════════════ */

    public function resolveDisk(): string
    {
        if (! $this->file_path) {
            return 'public';
        }
        return Storage::disk('public')->exists($this->file_path) ? 'public' : 'local';
    }

    public function fullPath(): ?string
    {
        if (! $this->file_path) {
            return null;
        }
        return Storage::disk($this->resolveDisk())->path($this->file_path);
    }

    /* ════════════════════════════════════════════════
     |  Accessors — file metadata
     * ════════════════════════════════════════════════ */

    public function getUrlAttribute(): ?string
    {
        return $this->file_path ? Storage::disk('public')->url($this->file_path) : null;
    }

    public function getOriginalNameAttribute(): string
    {
        return $this->file_path ? basename($this->file_path) : 'document';
    }

    public function getMimeTypeAttribute(): string
    {
        $path = $this->fullPath();

        if ($path && is_file($path)) {
            if (function_exists('finfo_open')) {
                $finfo = @finfo_open(FILEINFO_MIME_TYPE);
                if ($finfo) {
                    $mime = @finfo_file($finfo, $path) ?: null;
                    @finfo_close($finfo);
                    if ($mime) {
                        return $mime;
                    }
                }
            }

            if (function_exists('mime_content_type')) {
                $mime = @mime_content_type($path);
                if ($mime) {
                    return $mime;
                }
            }
        }

        $ext = strtolower(pathinfo((string) $this->file_path, PATHINFO_EXTENSION));
        return [
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'webp' => 'image/webp',
            'gif'  => 'image/gif',
            'bmp'  => 'image/bmp',
            'svg'  => 'image/svg+xml',
            'pdf'  => 'application/pdf',
        ][$ext] ?? 'application/octet-stream';
    }

    public function getSizeBytesAttribute(): int
    {
        $path = $this->fullPath();
        if ($path && is_file($path)) {
            return (int) @filesize($path);
        }
        return 0;
    }

    public function getSizeForHumansAttribute(): string
    {
        $bytes = $this->size_bytes;
        if ($bytes <= 0) {
            return '—';
        }
        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        $value = (float) $bytes;
        while ($value >= 1024 && $i < count($units) - 1) {
            $value /= 1024;
            $i++;
        }
        return round($value, 2) . ' ' . $units[$i];
    }

    public function getIsImageAttribute(): bool
    {
        if (str_starts_with($this->mime_type, 'image/')) {
            return true;
        }
        $ext = strtolower(pathinfo((string) $this->file_path, PATHINFO_EXTENSION));
        return in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'], true);
    }

    public function getIsPdfAttribute(): bool
    {
        if ($this->mime_type === 'application/pdf') {
            return true;
        }
        return strtolower(pathinfo((string) $this->file_path, PATHINFO_EXTENSION)) === 'pdf';
    }

    /* ════════════════════════════════════════════════
     |  Scopes
     * ════════════════════════════════════════════════ */

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopeRejected($query)
    {
        return $query->where('status', 'rejected');
    }

    /* ════════════════════════════════════════════════
     |  Helpers
     * ════════════════════════════════════════════════ */

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }
}