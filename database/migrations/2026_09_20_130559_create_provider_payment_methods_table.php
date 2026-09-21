<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('provider_payment_methods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('provider_id')->constrained()->cascadeOnDelete();

            $table->enum('method', ['telebirr', 'cbebirr', 'mpesa', 'bank']);
            $table->string('account_name');
            $table->string('account_number');
            $table->string('bank_name')->nullable();     // only for method=bank
            $table->string('tin_number')->nullable();

            $table->boolean('is_primary')->default(true);
            $table->boolean('is_verified')->default(false);
            $table->timestamp('verified_at')->nullable();

            $table->timestamps();

            $table->index(['provider_id', 'is_primary']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('provider_payment_methods');
    }
};