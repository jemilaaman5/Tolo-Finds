<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('corporate_service_requests', function (Blueprint $table) {
            $table->id('request_id');
            $table->string('request_code', 50)->unique();          // CSR-00001

            // Who owns it
            $table->foreignId('corporate_client_id')
                ->constrained('corporate_clients')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            // What is being requested — reference the real Service model
            $table->foreignId('service_id')
                ->constrained('services')                            // adjust if your table name differs
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            // Snapshot (so historical requests survive if the service changes/deletes)
            $table->string('service_title_snapshot', 200);
            $table->decimal('price_snapshot', 14, 2)->default(0);
            $table->string('price_type_snapshot', 50)->nullable();

            // Request-specific fields
            $table->text('service_description')->nullable();         // client's own notes
            $table->string('service_category', 100)->nullable();     // free-text summary at time of request
            $table->enum('priority', ['low', 'normal', 'high', 'urgent'])
                ->default('normal');

            $table->string('location', 255)->nullable();
            $table->date('preferred_date')->nullable();
            $table->dateTime('requested_at')->useCurrent();

            // Cost estimate / quote (admin can adjust)
            $table->decimal('estimated_cost', 14, 2)->default(0);

            // Workflow
            $table->enum('status', [
                'draft', 'submitted', 'in_review',
                'approved', 'rejected', 'completed', 'cancelled',
            ])->default('draft');

            $table->text('admin_notes')->nullable();
            $table->string('rejection_reason', 500)->nullable();

            // Workflow users
            $table->foreignId('created_by')->nullable()
                ->constrained('users')->cascadeOnUpdate()->nullOnDelete();

            $table->foreignId('assigned_to')->nullable()
                ->constrained('users')->cascadeOnUpdate()->nullOnDelete();

            $table->foreignId('reviewed_by')->nullable()
                ->constrained('users')->cascadeOnUpdate()->nullOnDelete();

            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            // Indexes
            $table->index('status');
            $table->index('priority');
            $table->index('requested_at');
            $table->index('preferred_date');
            $table->index(['corporate_client_id', 'status'], 'idx_client_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('corporate_service_requests');
    }
};