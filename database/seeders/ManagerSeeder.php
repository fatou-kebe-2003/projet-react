<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class ManagerSeeder extends Seeder
{
    /**
     * Le SEUL manager de l'application. Le rôle "manager" ne pourra
     * plus jamais être créé ailleurs (voir UserController::store).
     *
     * ⚠️ Changez ce mot de passe temporaire avant la mise en production.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'manager@app.test'],
            [
                'name' => 'Manager Principal',
                'password' => Hash::make('password'),
                'role' => User::ROLE_MANAGER,
                'must_change_password' => true,
                'is_active' => true,
            ]
        );

        $this->command->info('Manager créé : manager@app.test / password (à changer à la première connexion)');
    }
}
