<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();

            $table->foreignId('project_id')->constrained()->cascadeOnDelete();

            // Le lead dev qui a créé la tâche prédéfinie
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();

            // Le développeur assigné (ou null si la tâche est libre)
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();

            $table->string('title');
            $table->text('description')->nullable();

            // unassigned | assigned | in_progress | done
            $table->string('status')->default('unassigned');

            // Date à laquelle le développeur est censé démarrer la tâche
            $table->date('planned_start_date');

            // Quand l'assignation a eu lieu (lead dev OU auto-prise par un dev)
            $table->timestamp('assigned_at')->nullable();

            // Quand le développeur a réellement commencé à travailler
            // (par exemple au moment où il crée la branche GitHub)
            $table->timestamp('started_at')->nullable();

            $table->timestamp('completed_at')->nullable();

            // Nom de la branche GitHub créée pour cette tâche
            $table->string('github_branch')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
