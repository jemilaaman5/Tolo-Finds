<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('providers', function (Blueprint $table) {
            $table->id();

            // Link to existing user
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();

            // Status workflow
            $table->enum('status', ['pending', 'under_review', 'approved', 'rejected', 'suspended'])
                  ->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();

            // ─── Identity ───
            $table->string('id_type')->nullable();
            $table->string('id_number')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->enum('gender', ['male', 'female', 'prefer_not_to_say'])->nullable();
            $table->string('address_line')->nullable();
            $table->string('sub_city')->nullable();
            $table->string('woreda')->nullable();
            $table->string('city')->default('Addis Ababa');

            // ─── Service (ONE service only) ───
            $table->foreignId('service_id')
                  ->nullable()
                  ->constrained('services')
                  ->nullOnDelete();

            $table->string('years_of_experience')->nullable(); // less1, 1-2, 3-5, 5-10, 10+
            $table->text('bio')->nullable();
            $table->json('languages_spoken')->nullable();
            $table->boolean('tools_available')->default(false);
            $table->boolean('travel_ready')->default(false);

            // ─── Pricing (per provider, since only one service) ───
            $table->enum('pricing_model', ['hourly', 'per-job', 'quote'])->nullable();
            $table->unsignedInteger('hourly_rate')->nullable();
            $table->unsignedInteger('minimum_job_price')->nullable();

            // ─── Service area & availability ───
            $table->unsignedSmallInteger('service_radius_km')->default(10);
            $table->json('working_days')->nullable();
            $table->time('working_hours_start')->nullable();
            $table->time('working_hours_end')->nullable();
            $table->boolean('accepts_instant_bookings')->default(true);
            $table->unsignedTinyInteger('max_jobs_per_day')->default(5);

            // ─── Consents ───
            $table->timestamp('accepted_terms_at')->nullable();
            $table->timestamp('accepted_privacy_at')->nullable();
            $table->timestamp('accepted_guidelines_at')->nullable();
            $table->timestamp('accepted_commission_at')->nullable();
            $table->timestamp('accepted_wallet_threshold_at')->nullable();
            $table->timestamp('background_check_consent_at')->nullable();

            $table->timestamps();

            $table->index('status');
            $table->index('service_id');
            $table->index(['sub_city', 'woreda']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('providers');
    }
};