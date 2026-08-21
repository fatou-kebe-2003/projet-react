<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    /**
     * GET /api/v1/projects
     *
     * Manager :
     * - voit tous les projets
     *
     * Lead dev :
     * - voit les projets dont il est lead dev
     * - voit également les projets dont il est membre
     *
     * Developer :
     * - voit les projets dont il est membre
     * - voit les projets dans lesquels il possède au moins
     *   une tâche qui lui est assignée
     */
    public function index(Request $request)
    {
        $user = $request->user();

        // Manager : tous les projets
        if ($user->isManager()) {
            $projects = Project::with([
                'leadDev',
                'members',
                'tasks.assignee',
            ])->latest()->get();

            return response()->json($projects);
        }

        // Autres utilisateurs
        $projects = Project::with([
                'leadDev',
                'members',
                'tasks.assignee',
            ])
            ->where(function ($query) use ($user) {

                // Le lead dev voit son projet
                $query->where('lead_dev_id', $user->id)

                    // Un membre voit le projet
                    ->orWhereHas('members', function ($memberQuery) use ($user) {
                        $memberQuery->where('users.id', $user->id);
                    })

                    // Un développeur voit les projets
                    // dans lesquels il a une tâche assignée
                    ->orWhereHas('tasks', function ($taskQuery) use ($user) {
                        $taskQuery->where('assigned_to', $user->id);
                    });
            })
            ->latest()
            ->get();

        return response()->json($projects);
    }

    /**
     * POST /api/v1/projects
     *
     * Réservé au manager.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'lead_dev_id' => ['nullable', 'exists:users,id'],
            'github_repo' => ['nullable', 'string'],

            'member_ids' => ['nullable', 'array'],
            'member_ids.*' => ['exists:users,id'],
        ]);

        // Vérifier le rôle du lead dev
        if (!empty($data['lead_dev_id'])) {
            $this->assertIsLeadDev($data['lead_dev_id']);
        }

        $project = Project::create([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'manager_id' => $request->user()->id,
            'lead_dev_id' => $data['lead_dev_id'] ?? null,
            'github_repo' => $data['github_repo'] ?? null,
        ]);

        // Ajouter les membres
        if (!empty($data['member_ids'])) {
            $project->members()->sync($data['member_ids']);
        }

        return response()->json(
            $project->load([
                'leadDev',
                'members',
                'tasks.assignee',
            ]),
            201
        );
    }

    /**
     * PATCH /api/v1/projects/{project}/assign-lead-dev
     *
     * Le manager assigne ou change le lead dev.
     */
    public function assignLeadDev(
        Request $request,
        Project $project
    ) {
        $data = $request->validate([
            'lead_dev_id' => ['required', 'exists:users,id'],
        ]);

        $this->assertIsLeadDev($data['lead_dev_id']);

        $project->update([
            'lead_dev_id' => $data['lead_dev_id'],
        ]);

        return response()->json(
            $project->load('leadDev')
        );
    }

    /**
     * PATCH /api/v1/projects/{project}/members
     *
     * Le manager ajoute ou retire des développeurs.
     */
    public function syncMembers(
        Request $request,
        Project $project
    ) {
        $data = $request->validate([
            'member_ids' => ['required', 'array'],
            'member_ids.*' => ['exists:users,id'],
        ]);

        $project->members()->sync($data['member_ids']);

        return response()->json(
            $project->load('members')
        );
    }

    /**
     * Vérifie que l'utilisateur possède bien le rôle lead_dev.
     */
    private function assertIsLeadDev(int $userId): void
    {
        $user = User::findOrFail($userId);

        if (!$user->isLeadDev()) {
            abort(
                422,
                "L'utilisateur choisi comme lead dev doit avoir le rôle lead_dev."
            );
        }
    }
}