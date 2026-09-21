<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();

            // Who created it (nullable = system)
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();

            // Delivery scope
            $table->enum('scope', ['user', 'role', 'all'])->default('user');
            $table->foreignId('target_user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('target_role')->nullable(); // Spatie role name

            // Content
            $table->string('title');
            $table->text('message');
            $table->enum('type', ['info', 'success', 'warning', 'error'])->default('info');
            $table->string('href')->nullable();

            $table->timestamps();

            $table->index(['scope', 'target_user_id']);
            $table->index(['scope', 'target_role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};