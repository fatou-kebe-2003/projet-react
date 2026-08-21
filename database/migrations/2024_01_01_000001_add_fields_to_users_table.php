<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Cette migration ajoute à la table "users" de base de Laravel
     * tout ce qui concerne les rôles, le statut, et l'intégration GitHub.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Rôle de l'utilisateur : manager, lead_dev ou developer
            $table->string('role')->default('developer')->after('email');

            // Le manager créé par le seeder doit changer son mot de passe
            // à la première connexion. Pour tout autre utilisateur créé
            // par le manager, on peut mettre la même règle si on veut.
            $table->boolean('must_change_password')->default(false)->after('role');

            // Permet au manager de désactiver / réactiver un compte
            $table->boolean('is_active')->default(true)->after('must_change_password');

            // Champs pour l'intégration GitHub (OAuth via Socialite)
            $table->string('github_id')->nullable()->after('is_active');
            $table->string('github_username')->nullable()->after('github_id');
            $table->text('github_token')->nullable()->after('github_username'); // token chiffré
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'role',
                'must_change_password',
                'is_active',
                'github_id',
                'github_username',
                'github_token',
            ]);
        });
    }
};
