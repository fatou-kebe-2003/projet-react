<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Sert à garder une trace de ce qui arrive à une tâche :
     * assignée par le lead dev, prise par un dev, perdue (expirée),
     * réassignée, terminée, etc. Très utile pour le débogage et
     * pour afficher un historique côté frontend.
     */
    public function up(): void
    {
        Schema::create('task_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();

            // ex: "assigned_by_lead", "taken_by_dev", "expired", "reassigned", "completed"
            $table->string('event');
            $table->text('note')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_logs');
    }
};
