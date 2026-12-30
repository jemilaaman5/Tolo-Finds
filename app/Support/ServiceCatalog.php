<?php

namespace App\Support;

class ServiceCatalog
{
    /**
     * Services that support tiered (light / medium / heavy) pricing.
     * All others use flat pricing.
     *
     * Add or remove slugs here to control which services show
     * three price fields instead of one.
     */
    protected const SERVICES_WITH_TIERED_PRICING = [
        'home_cleaning',
        'general_services',
        'general',
        'plumbing',
        'electrical',
        'carpentry',
        'painting',
        'moving',
    ];

    /* ─────────────── Core API ─────────────── */

    /**
     * Returns true if the given service supports light/medium/heavy
     * (issue-size based) pricing. Accepts a single slug or an array.
     *
     *   supportsIssueSize('home_cleaning')            → true
     *   supportsIssueSize('some_flat_service')        → false
     *   supportsIssueSize(['plumbing', 'painting'])   → true if ANY matches
     */
    public static function supportsIssueSize(string|array|null $service = null): bool
    {
        if ($service === null) {
            return false;
        }

        $slugs = is_array($service) ? $service : [$service];

        foreach ($slugs as $slug) {
            $slug = strtolower(trim((string) $slug));

            if ($slug === '') {
                continue;
            }

            if (in_array($slug, self::SERVICES_WITH_TIERED_PRICING, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Return the tiered price bands for a service.
     * Useful for UI dropdowns / validation.
     *
     * @return list<string>
     */
    public static function issueSizesFor(string $serviceSlug): array
    {
        return self::supportsIssueSize($serviceSlug)
            ? ['light', 'medium', 'heavy']
            : ['flat'];
    }

    /* ─────────────── Normalizers ─────────────── */

    /**
     * Normalize a list of service IDs from various shapes.
     *
     * @return list<string>
     */
    public static function normalizeIds(mixed $raw): array
    {
        $ids = [];

        if (is_array($raw)) {
            $ids = $raw;
        } elseif (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $ids = json_last_error() === JSON_ERROR_NONE && is_array($decoded)
                ? $decoded
                : array_map('trim', explode(',', $raw));
        }

        $ids = array_map(fn ($v) => strtolower(trim((string) $v)), $ids);
        $ids = array_filter($ids, fn ($v) => $v !== '');

        return array_values(array_unique($ids));
    }

    /**
     * Normalize pricing rows.
     *
     * @return list<array{service_item_id: string, price_etb: float|null}>
     */
    public static function normalizePricing(mixed $raw): array
    {
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $raw = json_last_error() === JSON_ERROR_NONE ? $decoded : [];
        }

        if (! is_array($raw)) {
            return [];
        }

        $out = [];

        foreach ($raw as $key => $row) {
            if (is_array($row)) {
                $id    = $row['service_item_id'] ?? $row['id'] ?? (is_string($key) ? $key : null);
                $price = $row['price_etb']       ?? $row['price'] ?? null;
            } else {
                $id    = is_string($key) ? $key : null;
                $price = $row;
            }

            $id = strtolower(trim((string) $id));
            if ($id === '') {
                continue;
            }

            $out[] = [
                'service_item_id' => $id,
                'price_etb'       => is_numeric($price) ? (float) $price : null,
            ];
        }

        return $out;
    }

    /**
     * Normalize working days.
     *
     * @return list<string>
     */
    public static function normalizeDays(mixed $raw): array
    {
        return self::normalizeIds($raw);
    }

    /* ─────────────── Introspection helpers ─────────────── */

    /**
     * All services that use tiered pricing.
     *
     * @return list<string>
     */
    public static function tieredServices(): array
    {
        return self::SERVICES_WITH_TIERED_PRICING;
    }

    /**
     * Check if a service is flat-priced (the inverse of tiered).
     */
    public static function supportsFlatPricing(string $serviceSlug): bool
    {
        return ! self::supportsIssueSize($serviceSlug);
    }
}