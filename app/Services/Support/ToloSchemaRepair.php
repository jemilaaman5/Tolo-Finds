<?php

namespace App\Services\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class ToloSchemaRepair
{
    private static bool $repairedNetwork = false;
    private static bool $repairedVerification = false;
    private static bool $repairedAll = false;

    public function repairForNetwork(): void
    {
        if (self::$repairedNetwork) return;
        self::$repairedNetwork = true;

        $this->ensureProviderFollowersTable();
        $this->ensureCustomerFollowersTable();
        $this->ensureAppNotificationsTable();
        $this->ensureNetworkSeenColumns();
        $this->repairProviderFollowerProfileIds();
        $this->repairForVerification();
    }

    public function repairForVerification(): void
    {
        if (self::$repairedVerification) return;
        self::$repairedVerification = true;
        $this->ensureProviderWarrantiesTable();

        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'phone_verified_at')) {
            try {
                DB::statement('ALTER TABLE `users` ADD COLUMN `phone_verified_at` TIMESTAMP NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: users.phone_verified_at', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (! Schema::hasTable('provider_profiles')) {
            return;
        }

        if (! Schema::hasColumn('provider_profiles', 'verified_at')) {
            try {
                DB::statement('ALTER TABLE `provider_profiles` ADD COLUMN `verified_at` TIMESTAMP NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_profiles.verified_at', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (! Schema::hasColumn('provider_profiles', 'verified_by')) {
            try {
                DB::statement('ALTER TABLE `provider_profiles` ADD COLUMN `verified_by` BIGINT UNSIGNED NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_profiles.verified_by', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (! Schema::hasColumn('provider_profiles', 'kyc_rejection_reason')) {
            try {
                DB::statement('ALTER TABLE `provider_profiles` ADD COLUMN `kyc_rejection_reason` VARCHAR(500) NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_profiles.kyc_rejection_reason', [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function repairProviderFollowerProfileIds(): void
    {
        if (! Schema::hasTable('provider_followers')
            || ! Schema::hasTable('provider_profiles')) {
            return;
        }

        try {
            DB::statement("
                UPDATE `provider_followers` pf
                INNER JOIN `provider_profiles` pp ON pp.user_id = pf.provider_profile_id
                SET pf.provider_profile_id = pp.id
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM `provider_profiles` ppx
                    WHERE ppx.id = pf.provider_profile_id
                )
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_followers.profile_id', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function repairForJobAccept(): void
    {
        $this->repairServiceOrderStatusColumn();
        $this->ensureServiceOrderProviderUserIdColumn();
        $this->ensureOrderStatusLogsTable();
        $this->ensureProviderProfileSubscriptionColumns();
    }

    public function repairServiceOrderStatusColumn(): void
    {
        if (! Schema::hasTable('service_orders')) {
            return;
        }

        try {
            $row = DB::selectOne("
                SELECT COLUMN_TYPE AS column_type
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'service_orders'
                  AND COLUMN_NAME = 'status'
                LIMIT 1
            ");

            $columnType = strtolower((string) ($row->column_type ?? ''));

            if ($columnType !== '' && str_starts_with($columnType, 'enum')) {
                DB::statement("
                    ALTER TABLE `service_orders`
                    MODIFY COLUMN `status` VARCHAR(32) NOT NULL DEFAULT 'pending'
                ");
            }
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: service_orders.status', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureServiceOrderProviderUserIdColumn(): void
    {
        if (! Schema::hasTable('service_orders')
            || Schema::hasColumn('service_orders', 'provider_user_id')) {
            return;
        }

        try {
            Schema::table('service_orders', function ($table) {
                $table->unsignedBigInteger('provider_user_id')->nullable()->after('provider_phone');
            });
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_user_id', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureOrderStatusLogsTable(): void
    {
        if (Schema::hasTable('order_status_logs')) {
            try {
                DB::statement("
                    ALTER TABLE `order_status_logs`
                    MODIFY COLUMN `status` VARCHAR(32) NOT NULL
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: order_status_logs.status', [
                    'error' => $e->getMessage(),
                ]);
            }

            return;
        }

        if (! Schema::hasTable('service_orders')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `order_status_logs` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `order_id` VARCHAR(32) NOT NULL,
                  `status` VARCHAR(32) NOT NULL,
                  `note` VARCHAR(255) NULL,
                  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                  PRIMARY KEY (`id`),
                  KEY `order_status_logs_order_id_index` (`order_id`),
                  CONSTRAINT `order_status_logs_order_id_foreign`
                    FOREIGN KEY (`order_id`) REFERENCES `service_orders` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: order_status_logs create', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureProviderProfileSubscriptionColumns(): void
    {
        if (! Schema::hasTable('provider_profiles')) {
            return;
        }

        $columns = [
            'free_bookings_used' => 'TINYINT UNSIGNED NOT NULL DEFAULT 0',
            'subscription_tier' => "VARCHAR(30) NOT NULL DEFAULT 'basic'",
            'is_featured' => 'TINYINT(1) NOT NULL DEFAULT 0',
            'is_verified_badge' => 'TINYINT(1) NOT NULL DEFAULT 0',
            'kyc_status' => "VARCHAR(20) NOT NULL DEFAULT 'none'",
            'latitude' => 'DECIMAL(10,7) NULL',
            'longitude' => 'DECIMAL(10,7) NULL',
            'last_seen_at' => 'TIMESTAMP NULL DEFAULT NULL',
            'service_radius_km' => 'DECIMAL(6,1) NOT NULL DEFAULT 15.0',
            'company_type' => "VARCHAR(20) NOT NULL DEFAULT 'self_employed'",
            'company_name' => 'VARCHAR(160) NULL',
            'working_hours_start' => "VARCHAR(5) NOT NULL DEFAULT '08:00'",
            'working_hours_end' => "VARCHAR(5) NOT NULL DEFAULT '18:00'",
            'working_days' => 'TEXT NULL',
        ];

        foreach ($columns as $name => $definition) {
            if (Schema::hasColumn('provider_profiles', $name)) {
                continue;
            }

            try {
                DB::statement("ALTER TABLE `provider_profiles` ADD COLUMN `{$name}` {$definition}");
            } catch (\Throwable $e) {
                Log::warning("ToloSchemaRepair: provider_profiles.{$name}", [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function ensureProviderSubscriptionTables(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        if (! Schema::hasTable('provider_subscriptions')) {
            try {
                DB::statement("
                    CREATE TABLE `provider_subscriptions` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `plan` VARCHAR(30) NOT NULL,
                      `status` VARCHAR(20) NOT NULL DEFAULT 'active',
                      `amount_etb` DECIMAL(10,2) NOT NULL,
                      `starts_at` TIMESTAMP NULL,
                      `ends_at` TIMESTAMP NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `provider_subscriptions_user_id_status_index` (`user_id`, `status`),
                      CONSTRAINT `provider_subscriptions_user_id_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_subscriptions', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (! Schema::hasTable('provider_wallets')) {
            try {
                DB::statement("
                    CREATE TABLE `provider_wallets` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `balance_etb` DECIMAL(12,2) NOT NULL DEFAULT 0,
                      `pending_withdrawal_etb` DECIMAL(12,2) NOT NULL DEFAULT 0,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `provider_wallets_user_id_unique` (`user_id`),
                      CONSTRAINT `provider_wallets_user_id_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_wallets', [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    protected function ensureProviderFollowersTable(): void
    {
        if (! Schema::hasTable('users')
            || ! Schema::hasTable('provider_profiles')
            || Schema::hasTable('provider_followers')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `provider_followers` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `customer_user_id` BIGINT UNSIGNED NOT NULL,
                  `provider_profile_id` BIGINT UNSIGNED NOT NULL,
                  `created_at` TIMESTAMP NULL,
                  `updated_at` TIMESTAMP NULL,
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `provider_followers_customer_provider_unique` (`customer_user_id`, `provider_profile_id`),
                  KEY `provider_followers_provider_created_idx` (`provider_profile_id`, `created_at`),
                  CONSTRAINT `provider_followers_customer_user_id_foreign`
                    FOREIGN KEY (`customer_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
                  CONSTRAINT `provider_followers_provider_profile_id_foreign`
                    FOREIGN KEY (`provider_profile_id`) REFERENCES `provider_profiles` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_followers', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function ensureCustomerFollowersTable(): void
    {
        if (! Schema::hasTable('users') || Schema::hasTable('customer_followers')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `customer_followers` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `provider_user_id` BIGINT UNSIGNED NOT NULL,
                  `customer_user_id` BIGINT UNSIGNED NOT NULL,
                  `created_at` TIMESTAMP NULL,
                  `updated_at` TIMESTAMP NULL,
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `customer_followers_provider_user_customer_user_unique` (`provider_user_id`, `customer_user_id`),
                  KEY `customer_followers_customer_created_idx` (`customer_user_id`, `created_at`),
                  CONSTRAINT `customer_followers_provider_user_id_foreign`
                    FOREIGN KEY (`provider_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
                  CONSTRAINT `customer_followers_customer_user_id_foreign`
                    FOREIGN KEY (`customer_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: customer_followers', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function ensureAppNotificationsTable(): void
    {
        if (! Schema::hasTable('users') || Schema::hasTable('app_notifications')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `app_notifications` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `user_id` BIGINT UNSIGNED NOT NULL,
                  `type` VARCHAR(40) NOT NULL,
                  `title` VARCHAR(255) NOT NULL,
                  `body` VARCHAR(500) NOT NULL,
                  `data` JSON NULL,
                  `read_at` TIMESTAMP NULL,
                  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                  PRIMARY KEY (`id`),
                  KEY `app_notifications_user_read_created_idx` (`user_id`, `read_at`, `created_at`),
                  CONSTRAINT `app_notifications_user_id_foreign`
                    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: app_notifications', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function ensureNetworkSeenColumns(): void
    {
        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'network_seen_at')) {
            try {
                DB::statement('ALTER TABLE `users` ADD COLUMN `network_seen_at` TIMESTAMP NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: users.network_seen_at', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'last_seen_at')) {
            try {
                DB::statement('ALTER TABLE `users` ADD COLUMN `last_seen_at` TIMESTAMP NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: users.last_seen_at', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if (Schema::hasTable('provider_profiles') && ! Schema::hasColumn('provider_profiles', 'network_seen_at')) {
            try {
                DB::statement('ALTER TABLE `provider_profiles` ADD COLUMN `network_seen_at` TIMESTAMP NULL DEFAULT NULL');
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_profiles.network_seen_at', [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function repairForWarranty(): void
    {
        $this->ensureProviderWarrantiesTable();
        $this->ensureWarrantyPeriodKeyColumn();
    }

    public function repairForBail(): void
    {
        $this->ensureProviderBailsTable();
        $this->ensureGuarantorColumns();
    }

    public function ensureGuarantorColumns(): void
    {
        if (! Schema::hasTable('provider_bails')) {
            return;
        }

        $columns = [
            'guarantor_relationship' => "ALTER TABLE `provider_bails` ADD COLUMN `guarantor_relationship` VARCHAR(40) NULL AFTER `guarantor_phone`",
            'guarantor_address' => "ALTER TABLE `provider_bails` ADD COLUMN `guarantor_address` VARCHAR(255) NULL AFTER `guarantor_relationship`",
            'id_document_type' => "ALTER TABLE `provider_bails` ADD COLUMN `id_document_type` VARCHAR(30) NULL AFTER `guarantor_national_id`",
            'id_document_path' => "ALTER TABLE `provider_bails` ADD COLUMN `id_document_path` VARCHAR(500) NULL AFTER `id_document_type`",
            'guarantor_photo_path' => "ALTER TABLE `provider_bails` ADD COLUMN `guarantor_photo_path` VARCHAR(500) NULL AFTER `id_document_path`",
            'terms_accepted_at' => "ALTER TABLE `provider_bails` ADD COLUMN `terms_accepted_at` TIMESTAMP NULL AFTER `signature_path`",
            'accuracy_confirmed_at' => "ALTER TABLE `provider_bails` ADD COLUMN `accuracy_confirmed_at` TIMESTAMP NULL AFTER `terms_accepted_at`",
            'responsibility_accepted_at' => "ALTER TABLE `provider_bails` ADD COLUMN `responsibility_accepted_at` TIMESTAMP NULL AFTER `accuracy_confirmed_at`",
            'signed_at' => "ALTER TABLE `provider_bails` ADD COLUMN `signed_at` TIMESTAMP NULL AFTER `responsibility_accepted_at`",
        ];

        foreach ($columns as $column => $sql) {
            if (Schema::hasColumn('provider_bails', $column)) {
                continue;
            }
            try {
                DB::statement($sql);
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: provider_bails.'.$column, [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function ensureWarrantyPeriodKeyColumn(): void
    {
        if (! Schema::hasTable('provider_warranties')) {
            return;
        }

        if (Schema::hasColumn('provider_warranties', 'period_key')) {
            return;
        }

        try {
            Schema::table('provider_warranties', function ($table) {
                $table->string('period_key', 20)->nullable()->after('duration_months');
            });
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_warranties.period_key', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureProviderBailsTable(): void
    {
        if (! Schema::hasTable('users') || Schema::hasTable('provider_bails')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `provider_bails` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `user_id` BIGINT UNSIGNED NOT NULL,
                  `type` VARCHAR(20) NULL,
                  `status` VARCHAR(30) NOT NULL DEFAULT 'none',
                  `guarantor_name` VARCHAR(120) NULL,
                  `guarantor_phone` VARCHAR(40) NULL,
                  `guarantor_relationship` VARCHAR(40) NULL,
                  `guarantor_address` VARCHAR(255) NULL,
                  `guarantor_national_id` VARCHAR(80) NULL,
                  `id_document_type` VARCHAR(30) NULL,
                  `id_document_path` VARCHAR(500) NULL,
                  `guarantor_photo_path` VARCHAR(500) NULL,
                  `signature_path` VARCHAR(500) NULL,
                  `terms_accepted_at` TIMESTAMP NULL,
                  `accuracy_confirmed_at` TIMESTAMP NULL,
                  `responsibility_accepted_at` TIMESTAMP NULL,
                  `signed_at` TIMESTAMP NULL,
                  `amount_etb` DECIMAL(10,2) NULL,
                  `payment_method` VARCHAR(30) NULL,
                  `payment_reference` VARCHAR(120) NULL,
                  `payment_status` VARCHAR(20) NULL,
                  `rejection_reason` VARCHAR(500) NULL,
                  `approved_at` TIMESTAMP NULL,
                  `approved_by` BIGINT UNSIGNED NULL,
                  `released_at` TIMESTAMP NULL,
                  `created_at` TIMESTAMP NULL,
                  `updated_at` TIMESTAMP NULL,
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `provider_bails_user_id_unique` (`user_id`),
                  CONSTRAINT `provider_bails_user_id_foreign`
                    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_bails', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureProviderWarrantiesTable(): void
    {
        if (! Schema::hasTable('users') || Schema::hasTable('provider_warranties')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE `provider_warranties` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                  `user_id` BIGINT UNSIGNED NOT NULL,
                  `type` VARCHAR(20) NULL,
                  `status` VARCHAR(30) NOT NULL DEFAULT 'none',
                  `coverage_description` TEXT NULL,
                  `duration_months` SMALLINT UNSIGNED NULL,
                  `period_key` VARCHAR(20) NULL,
                  `id_document_type` VARCHAR(30) NULL,
                  `id_document_path` VARCHAR(500) NULL,
                  `signature_path` VARCHAR(500) NULL,
                  `terms_accepted_at` TIMESTAMP NULL,
                  `fee_amount_etb` DECIMAL(10,2) NULL,
                  `payment_method` VARCHAR(30) NULL,
                  `payment_reference` VARCHAR(120) NULL,
                  `payment_status` VARCHAR(20) NULL,
                  `rejection_reason` VARCHAR(500) NULL,
                  `approved_at` TIMESTAMP NULL,
                  `approved_by` BIGINT UNSIGNED NULL,
                  `created_at` TIMESTAMP NULL,
                  `updated_at` TIMESTAMP NULL,
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `provider_warranties_user_id_unique` (`user_id`),
                  CONSTRAINT `provider_warranties_user_id_foreign`
                    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: provider_warranties', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function ensureAdvertisements(): void
    {
        if (! Schema::hasTable('advertisements')) {
            try {
                DB::statement("
                    CREATE TABLE `advertisements` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `advertiser_role` VARCHAR(20) NOT NULL DEFAULT 'customer',
                      `ad_type` VARCHAR(40) NOT NULL,
                      `title` VARCHAR(160) NOT NULL,
                      `category` VARCHAR(80) NOT NULL,
                      `description` TEXT NOT NULL,
                      `cover_path` VARCHAR(500) NULL,
                      `gallery_paths` JSON NULL,
                      `video_path` VARCHAR(500) NULL,
                      `price_type` VARCHAR(30) NOT NULL DEFAULT 'negotiable',
                      `price` DECIMAL(12,2) NULL,
                      `contact_person` VARCHAR(120) NULL,
                      `phone` VARCHAR(40) NULL,
                      `whatsapp` VARCHAR(40) NULL,
                      `email` VARCHAR(120) NULL,
                      `region` VARCHAR(80) NULL,
                      `city` VARCHAR(80) NULL,
                      `sub_city` VARCHAR(80) NULL,
                      `address` VARCHAR(255) NULL,
                      `latitude` DECIMAL(10,7) NULL,
                      `longitude` DECIMAL(10,7) NULL,
                      `duration_days` SMALLINT UNSIGNED NOT NULL DEFAULT 30,
                      `visibility` VARCHAR(20) NOT NULL DEFAULT 'everyone',
                      `tags` JSON NULL,
                      `boost_tier` VARCHAR(30) NOT NULL DEFAULT 'standard',
                      `status` VARCHAR(20) NOT NULL DEFAULT 'draft',
                      `rejection_reason` VARCHAR(500) NULL,
                      `admin_notes` VARCHAR(500) NULL,
                      `starts_at` TIMESTAMP NULL,
                      `ends_at` TIMESTAMP NULL,
                      `approved_at` TIMESTAMP NULL,
                      `reviewed_at` TIMESTAMP NULL,
                      `reviewed_by` BIGINT UNSIGNED NULL,
                      `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `save_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `terms_accepted_at` TIMESTAMP NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `advertisements_user_id_index` (`user_id`),
                      KEY `advertisements_status_index` (`status`),
                      CONSTRAINT `advertisements_user_id_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: advertisements', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('advertisement_saves')) {
            try {
                DB::statement("
                    CREATE TABLE `advertisement_saves` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `advertisement_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `advertisement_saves_unique` (`advertisement_id`, `user_id`),
                      CONSTRAINT `advertisement_saves_ad_foreign`
                        FOREIGN KEY (`advertisement_id`) REFERENCES `advertisements` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `advertisement_saves_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: advertisement_saves', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('advertisement_reports')) {
            try {
                DB::statement("
                    CREATE TABLE `advertisement_reports` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `advertisement_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `reason` VARCHAR(255) NOT NULL,
                      `details` TEXT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `advertisement_reports_ad_index` (`advertisement_id`),
                      CONSTRAINT `advertisement_reports_ad_foreign`
                        FOREIGN KEY (`advertisement_id`) REFERENCES `advertisements` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `advertisement_reports_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: advertisement_reports', ['error' => $e->getMessage()]);
            }
        }

        // Facebook-style CTA buttons + social engagement.
        foreach ([
            'action_buttons' => 'JSON NULL',
            'like_count' => 'INT UNSIGNED NOT NULL DEFAULT 0',
            'comment_count' => 'INT UNSIGNED NOT NULL DEFAULT 0',
            'booking_url' => 'VARCHAR(500) NULL',
        ] as $col => $def) {
            if (Schema::hasColumn('advertisements', $col)) {
                continue;
            }
            try {
                DB::statement("ALTER TABLE `advertisements` ADD COLUMN `{$col}` {$def}");
            } catch (\Throwable $e) {
                Log::warning("ToloSchemaRepair: advertisements.{$col}", ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('advertisement_likes')) {
            try {
                DB::statement("
                    CREATE TABLE `advertisement_likes` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `advertisement_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `advertisement_likes_unique` (`advertisement_id`, `user_id`),
                      CONSTRAINT `advertisement_likes_ad_foreign`
                        FOREIGN KEY (`advertisement_id`) REFERENCES `advertisements` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `advertisement_likes_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: advertisement_likes', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('advertisement_comments')) {
            try {
                DB::statement("
                    CREATE TABLE `advertisement_comments` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `advertisement_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `body` TEXT NOT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `advertisement_comments_ad_index` (`advertisement_id`),
                      CONSTRAINT `advertisement_comments_ad_foreign`
                        FOREIGN KEY (`advertisement_id`) REFERENCES `advertisements` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `advertisement_comments_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: advertisement_comments', ['error' => $e->getMessage()]);
            }
        }

        // Keep pending ads awaiting admin approval (do not auto-promote).
    }

    public function ensurePortfolios(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        if (! Schema::hasTable('portfolios')) {
            try {
                DB::statement("
                    CREATE TABLE `portfolios` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `title` VARCHAR(160) NOT NULL,
                      `category` VARCHAR(80) NOT NULL,
                      `subcategory` VARCHAR(80) NULL,
                      `description` TEXT NOT NULL,
                      `location` VARCHAR(255) NULL,
                      `completed_date` DATE NULL,
                      `price_min` DECIMAL(12,2) NULL,
                      `price_max` DECIMAL(12,2) NULL,
                      `price_label` VARCHAR(120) NULL,
                      `cover_path` VARCHAR(500) NULL,
                      `status` VARCHAR(20) NOT NULL DEFAULT 'draft',
                      `rejection_reason` VARCHAR(500) NULL,
                      `is_verified_work` TINYINT(1) NOT NULL DEFAULT 0,
                      `customer_approved` TINYINT(1) NOT NULL DEFAULT 0,
                      `warranty_available` TINYINT(1) NOT NULL DEFAULT 0,
                      `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `like_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `comment_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `save_count` INT UNSIGNED NOT NULL DEFAULT 0,
                      `reviewed_at` TIMESTAMP NULL,
                      `reviewed_by` BIGINT UNSIGNED NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `portfolios_user_id_index` (`user_id`),
                      KEY `portfolios_status_index` (`status`),
                      CONSTRAINT `portfolios_user_id_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolios', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('portfolio_media')) {
            try {
                DB::statement("
                    CREATE TABLE `portfolio_media` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `portfolio_id` BIGINT UNSIGNED NOT NULL,
                      `media_type` VARCHAR(20) NOT NULL DEFAULT 'image',
                      `media_path` VARCHAR(500) NOT NULL,
                      `thumbnail_path` VARCHAR(500) NULL,
                      `caption` VARCHAR(160) NULL,
                      `label` VARCHAR(40) NULL,
                      `duration_seconds` INT UNSIGNED NULL,
                      `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `portfolio_media_portfolio_id_index` (`portfolio_id`),
                      CONSTRAINT `portfolio_media_portfolio_foreign`
                        FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolio_media', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('portfolio_likes')) {
            try {
                DB::statement("
                    CREATE TABLE `portfolio_likes` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `portfolio_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `portfolio_likes_unique` (`portfolio_id`, `user_id`),
                      CONSTRAINT `portfolio_likes_portfolio_foreign`
                        FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `portfolio_likes_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolio_likes', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('portfolio_saves')) {
            try {
                DB::statement("
                    CREATE TABLE `portfolio_saves` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `portfolio_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `portfolio_saves_unique` (`portfolio_id`, `user_id`),
                      CONSTRAINT `portfolio_saves_portfolio_foreign`
                        FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `portfolio_saves_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolio_saves', ['error' => $e->getMessage()]);
            }
        }

        if (! Schema::hasTable('portfolio_comments')) {
            try {
                DB::statement("
                    CREATE TABLE `portfolio_comments` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `portfolio_id` BIGINT UNSIGNED NOT NULL,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `body` TEXT NOT NULL,
                      `rating` TINYINT UNSIGNED NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `portfolio_comments_portfolio_id_index` (`portfolio_id`),
                      CONSTRAINT `portfolio_comments_portfolio_foreign`
                        FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios` (`id`) ON DELETE CASCADE,
                      CONSTRAINT `portfolio_comments_user_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolio_comments', ['error' => $e->getMessage()]);
            }
        }

        // Portfolios publish immediately — promote older pending items.
        if (Schema::hasTable('portfolios')) {
            try {
                DB::table('portfolios')
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'active',
                        'updated_at' => now(),
                    ]);
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: portfolios pending→active', [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function ensureCustomerVerification(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        if (! Schema::hasTable('customer_documents')) {
            try {
                DB::statement("
                    CREATE TABLE `customer_documents` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `type` VARCHAR(40) NOT NULL,
                      `file_path` VARCHAR(500) NOT NULL,
                      `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
                      `full_name` VARCHAR(120) NULL,
                      `date_of_birth` DATE NULL,
                      `id_number` VARCHAR(80) NULL,
                      `id_expiry_date` DATE NULL,
                      `notes` VARCHAR(500) NULL,
                      `reviewed_at` TIMESTAMP NULL,
                      `reviewed_by` BIGINT UNSIGNED NULL,
                      `created_at` TIMESTAMP NULL,
                      `updated_at` TIMESTAMP NULL,
                      PRIMARY KEY (`id`),
                      KEY `customer_documents_user_id_index` (`user_id`),
                      KEY `customer_documents_status_index` (`status`),
                      CONSTRAINT `customer_documents_user_id_foreign`
                        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {
                Log::warning('ToloSchemaRepair: customer_documents', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $columns = [
            'identity_status' => "VARCHAR(20) NOT NULL DEFAULT 'none'",
            'identity_rejection_reason' => 'VARCHAR(500) NULL',
            'identity_verified_at' => 'TIMESTAMP NULL DEFAULT NULL',
            'address_region' => 'VARCHAR(80) NULL',
            'address_city' => 'VARCHAR(80) NULL',
            'address_woreda' => 'VARCHAR(80) NULL',
            'address_kebele' => 'VARCHAR(80) NULL',
            'address_house_number' => 'VARCHAR(40) NULL',
            'address_latitude' => 'DECIMAL(10,7) NULL',
            'address_longitude' => 'DECIMAL(10,7) NULL',
            'address_verified_at' => 'TIMESTAMP NULL DEFAULT NULL',
            'address_status' => "VARCHAR(20) NOT NULL DEFAULT 'none'",
        ];

        foreach ($columns as $name => $definition) {
            if (Schema::hasColumn('users', $name)) {
                continue;
            }
            try {
                DB::statement("ALTER TABLE `users` ADD COLUMN `{$name}` {$definition}");
            } catch (\Throwable $e) {
                Log::warning("ToloSchemaRepair: users.{$name}", [
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function ensureBlogsAndNews(): void
    {
        if (Schema::hasTable('blogs') && Schema::hasTable('news_posts')) {
            return;
        }

        try {
            $sql = database_path('sql/create_blogs_and_news.sql');
            if (is_file($sql)) {
                DB::unprepared(file_get_contents($sql));
            }
        } catch (\Throwable $e) {
            Log::warning('ToloSchemaRepair: blogs/news', ['error' => $e->getMessage()]);
        }
    }

    public function ensureLoyaltyTables(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        if (! Schema::hasColumn('users', 'referral_code')) {
            try {
                DB::statement("ALTER TABLE `users` ADD COLUMN `referral_code` VARCHAR(16) NULL UNIQUE");
            } catch (\Throwable $e) {}
        }

        if (! Schema::hasColumn('users', 'referred_by_user_id')) {
            try {
                DB::statement("ALTER TABLE `users` ADD COLUMN `referred_by_user_id` BIGINT UNSIGNED NULL");
            } catch (\Throwable $e) {}
        }

        if (! Schema::hasTable('loyalty_accounts')) {
            try {
                DB::statement("
                    CREATE TABLE IF NOT EXISTS `loyalty_accounts` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `role` VARCHAR(20) NOT NULL,
                      `points_balance` INT UNSIGNED NOT NULL DEFAULT 0,
                      `lifetime_points` INT UNSIGNED NOT NULL DEFAULT 0,
                      `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
                      `featured_until` TIMESTAMP NULL DEFAULT NULL,
                      `subscription_discount_pct` TINYINT UNSIGNED NOT NULL DEFAULT 0,
                      `created_at` TIMESTAMP NULL DEFAULT NULL,
                      `updated_at` TIMESTAMP NULL DEFAULT NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `loyalty_accounts_user_role_unique` (`user_id`, `role`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {}
        }

        if (! Schema::hasTable('loyalty_transactions')) {
            try {
                DB::statement("
                    CREATE TABLE IF NOT EXISTS `loyalty_transactions` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `role` VARCHAR(20) NOT NULL,
                      `action_type` VARCHAR(64) NOT NULL,
                      `reference_id` VARCHAR(64) NULL DEFAULT NULL,
                      `points` INT NOT NULL,
                      `description` VARCHAR(255) NULL DEFAULT NULL,
                      `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `loyalty_tx_unique` (`user_id`, `role`, `action_type`, `reference_id`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {}
        }

        if (! Schema::hasTable('loyalty_redemptions')) {
            try {
                DB::statement("
                    CREATE TABLE IF NOT EXISTS `loyalty_redemptions` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `user_id` BIGINT UNSIGNED NOT NULL,
                      `role` VARCHAR(20) NOT NULL,
                      `reward_code` VARCHAR(64) NOT NULL,
                      `points_spent` INT UNSIGNED NOT NULL,
                      `status` VARCHAR(20) NOT NULL DEFAULT 'completed',
                      `metadata` JSON NULL DEFAULT NULL,
                      `created_at` TIMESTAMP NULL DEFAULT NULL,
                      `updated_at` TIMESTAMP NULL DEFAULT NULL,
                      PRIMARY KEY (`id`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {}
        }

        if (! Schema::hasTable('loyalty_referrals')) {
            try {
                DB::statement("
                    CREATE TABLE IF NOT EXISTS `loyalty_referrals` (
                      `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                      `referrer_user_id` BIGINT UNSIGNED NOT NULL,
                      `referred_user_id` BIGINT UNSIGNED NOT NULL,
                      `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
                      `completed_at` TIMESTAMP NULL DEFAULT NULL,
                      `created_at` TIMESTAMP NULL DEFAULT NULL,
                      `updated_at` TIMESTAMP NULL DEFAULT NULL,
                      PRIMARY KEY (`id`),
                      UNIQUE KEY `loyalty_referrals_referred_unique` (`referred_user_id`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                ");
            } catch (\Throwable $e) {}
        }

        if (Schema::hasTable('wallet_transactions') && ! Schema::hasColumn('wallet_transactions', 'role')) {
            try {
                DB::statement("ALTER TABLE `wallet_transactions` ADD COLUMN `role` VARCHAR(20) NOT NULL DEFAULT 'customer' AFTER `user_id`");
            } catch (\Throwable $e) {}
        }

        $this->ensureWalletTopUpRequestsTable();
    }

    public function ensureWalletTopUpRequestsTable(): void
    {
        if (Schema::hasTable('wallet_top_up_requests')) {
            return;
        }

        try {
            DB::statement("
                CREATE TABLE IF NOT EXISTS `wallet_top_up_requests` (
                  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  `user_id` BIGINT UNSIGNED NOT NULL,
                  `role` VARCHAR(32) NOT NULL DEFAULT 'provider',
                  `amount_etb` DECIMAL(12, 2) NOT NULL,
                  `payment_method` VARCHAR(40) NOT NULL,
                  `transaction_reference` VARCHAR(128) NULL DEFAULT NULL,
                  `sender_phone` VARCHAR(32) NULL DEFAULT NULL,
                  `sender_name` VARCHAR(128) NULL DEFAULT NULL,
                  `receipt_url` VARCHAR(512) NULL DEFAULT NULL,
                  `status` VARCHAR(32) NOT NULL DEFAULT 'pending',
                  `admin_notes` TEXT NULL DEFAULT NULL,
                  `approved_by` BIGINT UNSIGNED NULL DEFAULT NULL,
                  `approved_at` TIMESTAMP NULL DEFAULT NULL,
                  `created_at` TIMESTAMP NULL DEFAULT NULL,
                  `updated_at` TIMESTAMP NULL DEFAULT NULL,
                  INDEX `wallet_top_up_user_status_idx` (`user_id`, `status`),
                  INDEX `wallet_top_up_role_status_idx` (`role`, `status`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            ");
        } catch (\Throwable $e) {
            try {
                Schema::create('wallet_top_up_requests', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('user_id');
                    $table->string('role', 32)->default('provider');
                    $table->decimal('amount_etb', 12, 2);
                    $table->string('payment_method', 40);
                    $table->string('transaction_reference', 128)->nullable();
                    $table->string('sender_phone', 32)->nullable();
                    $table->string('sender_name', 128)->nullable();
                    $table->string('receipt_url', 512)->nullable();
                    $table->string('status', 32)->default('pending');
                    $table->text('admin_notes')->nullable();
                    $table->unsignedBigInteger('approved_by')->nullable();
                    $table->timestamp('approved_at')->nullable();
                    $table->timestamps();
                });
            } catch (\Throwable $e2) {
                Log::warning('ToloSchemaRepair: wallet_top_up_requests', ['error' => $e2->getMessage()]);
            }
        }
    }
}
