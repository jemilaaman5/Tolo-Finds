<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('corporate_clients', function (Blueprint $table) {
            $table->id();

            // Link to the login user
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();

            // Company info
            $table->string('company_name');
            $table->string('legal_name')->nullable();
            $table->string('tin_number')->nullable();
            $table->string('business_license_no')->nullable();
            $table->string('industry')->nullable();
            $table->enum('company_size', ['micro', 'small', 'medium', 'large', 'enterprise'])->default('small');
            $table->year('established_year')->nullable();
            $table->string('website')->nullable();

            // Primary contact
            $table->string('contact_name');
            $table->string('contact_title')->nullable();
            $table->string('contact_email');
            $table->string('contact_phone');
            $table->string('contact_alt_phone')->nullable();

            // Address
            $table->string('address_line')->nullable();
            $table->string('city')->nullable();
            $table->string('sub_city')->nullable();
            $table->string('woreda')->nullable();
            $table->string('country')->default('Ethiopia');

            // Billing
            $table->string('billing_email')->nullable();
            $table->string('billing_phone')->nullable();
            $table->text('billing_address')->nullable();
            $table->enum('preferred_payment', ['bank_transfer', 'telebirr', 'cbebirr', 'cheque', 'invoice'])->default('bank_transfer');
            $table->string('bank_name')->nullable();
            $table->string('bank_account_name')->nullable();
            $table->string('bank_account_number')->nullable();

            // Compliance docs
            $table->string('license_document')->nullable();     // storage path
            $table->string('tin_document')->nullable();
            $table->string('logo')->nullable();

            // Approval
            $table->enum('status', ['pending', 'under_review', 'approved', 'rejected', 'suspended'])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->text('admin_notes')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('rejected_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
            $table->index('company_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('corporate_clients');
    }
};