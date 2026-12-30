<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;

class MediaUrl
{
    /**
     * Generate a public URL for a media file.
     */
    public static function public(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        // If it's already a full URL (starts with http), return it as is
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        // Otherwise, generate the public storage URL
        return Storage::disk('public')->url($path);
    }
}