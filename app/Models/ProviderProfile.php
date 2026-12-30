<?php

namespace App\Models;

use App\Services\Provider\ProviderVerificationService;
use App\Support\MediaUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProviderProfile extends Model
{
    protected $fillable = [
        'user_id',
        'slug',
        'username',
        'bio',
        'years_experience',
        'service_location',
        'avatar_path',
        'avatar_emoji',
        'fayda_number',
        'service_item_ids',
        'service_pricing',
        'rating',
        'jobs_completed',
        'is_available',
        'free_bookings_used',
        'kyc_status',
        'is_verified_badge',
        'verified_at',
        'verified_by',
        'kyc_rejection_reason',
        'subscription_tier',
        'is_featured',
        'latitude',
        'longitude',
        'service_radius_km',
        'company_type',
        'company_name',
        'working_hours_start',
        'working_hours_end',
        'working_days',
        'last_seen_at',
        'network_seen_at',
    ];

    protected $casts = [
        'service_item_ids'   => 'array',
        'service_pricing'    => 'array',
        'working_days'       => 'array',
        'rating'             => 'float',
        'jobs_completed'     => 'integer',
        'is_available'       => 'boolean',
        'years_experience'   => 'integer',
        'free_bookings_used' => 'integer',
        'is_verified_badge'  => 'boolean',
        'verified_at'        => 'datetime',
        'is_featured'        => 'boolean',
        'latitude'           => 'float',
        'longitude'          => 'float',
        'service_radius_km'  => 'float',
        'last_seen_at'       => 'datetime',
        'network_seen_at'    => 'datetime',
    ];

    /* ════════════════════════════════════════════════
     |  Relationships
     * ════════════════════════════════════════════════ */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Documents uploaded by this provider.
     * ProviderDocument is keyed by user_id, so we match on user_id.
     */
    public function documents(): HasMany
    {
        return $this->hasMany(ProviderDocument::class, 'user_id', 'user_id');
    }

    /* ════════════════════════════════════════════════
     |  API payload
     * ════════════════════════════════════════════════ */

    public function toApiPayload(): array
    {
        $this->loadMissing('user');
        $trust = app(ProviderVerificationService::class)->trustPayload($this, $this->user);

        return [
            'slug' => $this->slug,
            'username' => $this->username,
            'bio' => $this->bio,
            'years_experience' => (int) $this->years_experience,
            'service_location' => $this->service_location,
            'avatar_url' => MediaUrl::public($this->avatar_path),
            'avatar_emoji' => $this->avatar_emoji,
            'fayda_number' => $this->fayda_number,
            'service_item_ids' => $this->service_item_ids ?? [],
            'service_pricing' => $this->normalizedServicePricing(),
            'rating' => $this->rating,
            'jobs_completed' => $this->jobs_completed,
            'is_available' => $this->is_available,
            'free_bookings_used' => (int) $this->free_bookings_used,
            'kyc_status' => $this->kyc_status ?? 'none',
            'is_verified_badge' => (bool) ($trust['is_verified_badge'] ?? false),
            'verification_status' => $trust['verification_status'] ?? 'none',
            'verification_level' => $trust['verification_level'] ?? 'none',
            'verified_at' => $this->verified_at?->toIso8601String(),
            'kyc_rejection_reason' => $this->kyc_rejection_reason,
            'trust_badges' => $trust['trust_badges'] ?? [],
            'subscription_tier' => $this->subscription_tier ?? 'basic',
            'is_featured' => (bool) $this->is_featured,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'service_radius_km' => (float) ($this->service_radius_km ?? 15),
            'company_type' => $this->company_type ?? 'self_employed',
            'company_name' => $this->company_name,
            'working_hours_start' => $this->working_hours_start ?? '08:00',
            'working_hours_end' => $this->working_hours_end ?? '18:00',
            'working_days' => $this->normalizedWorkingDays(),
            'working_schedule_label' => $this->workingScheduleLabel(),
            'company_type_label' => $this->companyTypeLabel(),
            'last_seen_at' => $this->last_seen_at?->toIso8601String(),
        ];
    }

    /* ════════════════════════════════════════════════
     |  Normalizers
     * ════════════════════════════════════════════════ */

    /**
     * @return list<string>
     */
    public function normalizedServiceItemIds(): array
    {
        $raw = $this->service_item_ids;
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $raw = $decoded;
            } else {
                $raw = array_map('trim', explode(',', $raw));
            }
        }
        if (! is_array($raw)) {
            return [];
        }

        $list = [];
        foreach ($raw as $item) {
            if (is_string($item)) {
                $s = trim($item);
                if (str_starts_with($s, '[') && str_ends_with($s, ']')) {
                    $inner = json_decode($s, true);
                    if (is_array($inner)) {
                        foreach ($inner as $i) {
                            if (is_string($i) && trim($i) !== '') {
                                $list[] = strtolower(trim($i));
                            }
                        }
                        continue;
                    }
                }
                if ($s !== '') {
                    $list[] = strtolower($s);
                }
            }
        }

        return array_values(array_unique(array_filter($list)));
    }

    /**
     * @return list<array{service_item_id: string, price_etb: float|null, price_light_etb: float|null, price_medium_etb: float|null, price_heavy_etb: float|null}>
     */
    public function normalizedServicePricing(): array
    {
        $raw = $this->service_pricing ?? [];
        if (! is_array($raw)) {
            return [];
        }

        $items = [];
        foreach ($raw as $row) {
            if (! is_array($row)) {
                continue;
            }
            $id = trim((string) ($row['service_item_id'] ?? ''));
            if ($id === '') {
                continue;
            }

            $legacy = $this->normalizePricingValue($row['price_etb'] ?? null);
            if (\App\Support\ServiceCatalog::supportsIssueSize($id)) {
                $light = $this->normalizePricingValue($row['price_light_etb'] ?? null) ?? $legacy;
                $medium = $this->normalizePricingValue($row['price_medium_etb'] ?? null) ?? $legacy;
                $heavy = $this->normalizePricingValue($row['price_heavy_etb'] ?? null) ?? $medium ?? $legacy;

                $items[] = [
                    'service_item_id' => $id,
                    'price_light_etb' => $light,
                    'price_medium_etb' => $medium,
                    'price_heavy_etb' => $heavy,
                    'price_etb' => $light ?? $medium ?? $heavy,
                ];
            } else {
                $flat = $legacy
                    ?? $this->normalizePricingValue($row['price_medium_etb'] ?? null)
                    ?? $this->normalizePricingValue($row['price_light_etb'] ?? null)
                    ?? $this->normalizePricingValue($row['price_heavy_etb'] ?? null);

                $entry = [
                    'service_item_id' => $id,
                    'price_etb' => $flat,
                ];

                if (! empty($row['name'])) {
                    $entry['name'] = trim((string) $row['name']);
                }
                if (! empty($row['category_id'])) {
                    $entry['category_id'] = trim((string) $row['category_id']);
                }
                if (! empty($row['description'])) {
                    $entry['description'] = trim((string) $row['description']);
                }
                if (! empty($row['included_service_ids']) && is_array($row['included_service_ids'])) {
                    $entry['included_service_ids'] = array_values(array_map('strval', $row['included_service_ids']));
                }

                $items[] = $entry;
            }
        }

        return $items;
    }

    protected function normalizePricingValue(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        $price = round((float) $value, 2);

        return $price > 0 ? $price : null;
    }

    /**
     * @return list<string>
     */
    public function normalizedWorkingDays(): array
    {
        $allowed = [
            'monday', 'tuesday', 'wednesday', 'thursday',
            'friday', 'saturday', 'sunday',
        ];
        $raw = $this->working_days;
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $raw = is_array($decoded)
                ? $decoded
                : array_values(array_filter(array_map('trim', explode(',', $raw))));
        }
        if (! is_array($raw) || $raw === []) {
            return $allowed;
        }

        $picked = [];
        foreach ($raw as $day) {
            $key = strtolower(trim((string) $day));
            if (in_array($key, $allowed, true) && ! in_array($key, $picked, true)) {
                $picked[] = $key;
            }
        }

        if ($picked === []) {
            return $allowed;
        }

        return array_values(array_intersect($allowed, $picked));
    }

    /* ════════════════════════════════════════════════
     |  Labels
     * ════════════════════════════════════════════════ */

    public function companyTypeLabel(): string
    {
        return ($this->company_type ?? 'self_employed') === 'organization'
            ? 'Organization'
            : 'Self employed';
    }

    public function workingScheduleLabel(): string
    {
        $days = $this->normalizedWorkingDays();
        $labels = [
            'monday' => 'Monday',
            'tuesday' => 'Tuesday',
            'wednesday' => 'Wednesday',
            'thursday' => 'Thursday',
            'friday' => 'Friday',
            'saturday' => 'Saturday',
            'sunday' => 'Sunday',
        ];
        $short = [
            'monday' => 'Mon',
            'tuesday' => 'Tue',
            'wednesday' => 'Wed',
            'thursday' => 'Thu',
            'friday' => 'Fri',
            'saturday' => 'Sat',
            'sunday' => 'Sun',
        ];

        $dayText = 'Monday – Sunday';
        if (count($days) !== 7) {
            $chunks = [];
            $run = [];
            foreach (array_keys($labels) as $key) {
                if (in_array($key, $days, true)) {
                    $run[] = $short[$key];
                } elseif ($run !== []) {
                    $chunks[] = $this->formatDayRun($run);
                    $run = [];
                }
            }
            if ($run !== []) {
                $chunks[] = $this->formatDayRun($run);
            }
            $dayText = implode(', ', $chunks);
        }

        $start = $this->formatTime12h($this->working_hours_start ?? '08:00');
        $end = $this->formatTime12h($this->working_hours_end ?? '18:00');

        return "{$dayText}, {$start} – {$end}";
    }

    /**
     * @param  list<string>  $run
     */
    protected function formatDayRun(array $run): string
    {
        if (count($run) === 1) {
            return $run[0];
        }
        if (count($run) === 2) {
            return $run[0].' & '.$run[1];
        }

        return $run[0].' – '.$run[count($run) - 1];
    }

    protected function formatTime12h(string $value): string
    {
        if (! preg_match('/^([01]\\d|2[0-3]):([0-5]\\d)$/', trim($value), $m)) {
            return '8:00 AM';
        }

        $hour = (int) $m[1];
        $minute = (int) $m[2];
        $period = $hour >= 12 ? 'PM' : 'AM';
        $displayHour = $hour % 12;
        if ($displayHour === 0) {
            $displayHour = 12;
        }

        return sprintf('%d:%02d %s', $displayHour, $minute, $period);
    }

    /**
     * @return array{
     *   company_type: string,
     *   company_type_label: string,
     *   company_name: string|null,
     *   working_hours_start: string,
     *   working_hours_end: string,
     *   working_days: list<string>,
     *   working_schedule_label: string
     * }
     */
    public function businessSchedulePayload(): array
    {
        return [
            'company_type' => $this->company_type ?? 'self_employed',
            'company_type_label' => $this->companyTypeLabel(),
            'company_name' => $this->company_name,
            'working_hours_start' => $this->working_hours_start ?? '08:00',
            'working_hours_end' => $this->working_hours_end ?? '18:00',
            'working_days' => $this->normalizedWorkingDays(),
            'working_schedule_label' => $this->workingScheduleLabel(),
        ];
    }

    /* ════════════════════════════════════════════════
     |  Helpers
     * ════════════════════════════════════════════════ */

    public function isReadyForSubmission(): bool
    {
        $required = ['national_id_front', 'national_id_back'];
        $have = $this->documents()
            ->whereIn('type', $required)
            ->pluck('type')
            ->unique()
            ->all();

        return empty(array_diff($required, $have))
            && ! empty($this->user?->fayda_number)
            && ! empty($this->bio)
            && ! empty($this->service_item_ids)
            && ! empty($this->service_pricing)
            && ! empty($this->working_days);
    }
}