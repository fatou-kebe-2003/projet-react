<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();

            // Le manager qui a créé le projet
            $table->foreignId('manager_id')->constrained('users')->cascadeOnDelete();

            // Chaque projet a UN SEUL lead développeur.
            // On le rend nullable au départ, car le manager pourrait
            // créer le projet avant d'assigner le lead dev.
            $table->foreignId('lead_dev_id')->nullable()->constrained('users')->nullOnDelete();

            // Dépôt GitHub lié au projet, ex: "mon-org/mon-repo"
            $table->string('github_repo')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
