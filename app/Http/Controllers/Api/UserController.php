<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * GET /api/v1/users
     *
     * Lister tous les utilisateurs.
     */
    public function index()
    {
        $users = User::orderBy('name')->get();

        return response()->json([
            'users' => $users
        ], 200);
    }

    /**
     * POST /api/v1/users
     *
     * Créer un nouvel utilisateur.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255'
            ],

            'email' => [
                'required',
                'email',
                'unique:users,email'
            ],

            'role' => [
                'required',
                Rule::in([
                    User::ROLE_LEAD_DEV,
                    User::ROLE_DEVELOPER
                ])
            ],
        ]);

        // Génération d'un mot de passe temporaire
        $temporaryPassword = Str::random(10);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
            'password' => Hash::make($temporaryPassword),
            'must_change_password' => true,
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'Utilisateur créé avec succès.',
            'user' => $user,
            'temporary_password' => $temporaryPassword,
        ], 201);
    }

    /**
     * PATCH /api/v1/users/{user}
     *
     * Modifier un utilisateur.
     */
    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255'
            ],

            'email' => [
                'sometimes',
                'required',
                'email',
                Rule::unique('users', 'email')->ignore($user->id)
            ],

            'role' => [
                'sometimes',
                'required',
                Rule::in([
                    User::ROLE_LEAD_DEV,
                    User::ROLE_DEVELOPER
                ])
            ],
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Utilisateur modifié avec succès.',
            'user' => $user->fresh(),
        ], 200);
    }

    /**
     * DELETE /api/v1/users/{user}
     *
     * Supprimer définitivement un utilisateur.
     */
    public function destroy(User $user)
    {
        // On interdit la suppression d'un manager
        if ($user->isManager()) {
            return response()->json([
                'message' => 'Impossible de supprimer un manager.'
            ], 403);
        }

        $user->delete();

        return response()->json([
            'message' => 'Utilisateur supprimé avec succès.'
        ], 200);
    }

    /**
     * PATCH /api/v1/users/{user}/deactivate
     *
     * Désactiver un utilisateur.
     */
    public function deactivate(User $user)
    {
        // Un manager ne peut pas être désactivé
        if ($user->isManager()) {
            return response()->json([
                'message' => 'Impossible de désactiver un manager.'
            ], 403);
        }

        $user->update([
            'is_active' => false
        ]);

        return response()->json([
            'message' => 'Utilisateur désactivé avec succès.',
            'user' => $user->fresh()
        ], 200);
    }

    /**
     * PATCH /api/v1/users/{user}/reactivate
     *
     * Réactiver un utilisateur.
     */
    public function reactivate(User $user)
    {
        $user->update([
            'is_active' => true
        ]);

        return response()->json([
            'message' => 'Utilisateur réactivé avec succès.',
            'user' => $user->fresh()
        ], 200);
    }
}