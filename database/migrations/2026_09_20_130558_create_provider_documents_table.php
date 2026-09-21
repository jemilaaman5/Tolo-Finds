<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('provider_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('provider_id')->constrained()->cascadeOnDelete();

            // Document type
            $table->enum('type', [
                'id_front',
                'id_back',
                'selfie_with_id',
                'certification',
                'portfolio_image',
                'police_clearance',
                'trade_license',
                'insurance_proof',
                'business_registry',
            ]);

            // File metadata
            $table->string('file_path');
            $table->string('original_name');
            $table->string('mime_type', 100);
            $table->unsignedInteger('size_bytes');

            // Per-document verification
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('review_notes')->nullable();

            $table->timestamps();

            $table->index(['provider_id', 'type']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('provider_documents');
    }
};