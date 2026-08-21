<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    /**
     * GET /api/v1/projects/{project}/tasks
     *
     * Liste les tâches d'un projet.
     */
    public function index(Project $project)
    {
        return response()->json(
            $project->tasks()
                ->with(['assignee', 'creator'])
                ->latest()
                ->get()
        );
    }

    /**
     * POST /api/v1/projects/{project}/tasks
     *
     * Seul le lead dev du projet peut créer une tâche.
     */
    public function store(Request $request, Project $project)
    {
        $user = $request->user();

        // Vérifier que l'utilisateur est le lead dev du projet
        if ((int) $project->lead_dev_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Seul le lead dev de ce projet peut créer des tâches.',
            ], 403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'planned_start_date' => ['required', 'date'],
        ]);

        $task = $project->tasks()->create([
            'created_by' => $user->id,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'planned_start_date' => $data['planned_start_date'],
            'status' => Task::STATUS_UNASSIGNED,
        ]);

        // Créer le log
        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'created',
        ]);

        return response()->json($task, 201);
    }

    /**
     * PATCH /api/v1/tasks/{task}
     *
     * Modifier une tâche.
     */
    public function update(Request $request, Task $task)
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'planned_start_date' => ['sometimes', 'nullable', 'date'],
        ]);

        $task->update($data);

        return response()->json([
            'message' => 'Tâche modifiée avec succès.',
            'data' => $task->fresh(),
        ]);
    }

    /**
     * PATCH /api/v1/tasks/{task}/assign
     *
     * Le lead dev du projet assigne manuellement
     * la tâche à un développeur.
     */
    public function assign(Request $request, Task $task)
    {
        $user = $request->user();

        /*
         * IMPORTANT :
         * Avant, $project n'était pas défini.
         *
         * On récupère maintenant le projet directement
         * depuis la tâche.
         */
        $project = $task->project;

        if (!$project) {
            return response()->json([
                'message' => 'Le projet associé à cette tâche est introuvable.',
            ], 404);
        }

        // Vérifier que l'utilisateur connecté est le lead dev
        if ((int) $project->lead_dev_id !== (int) $user->id) {
            return response()->json([
                'message' => 'Seul le lead dev de ce projet peut assigner cette tâche.',
            ], 403);
        }

        $data = $request->validate([
            'developer_id' => ['required', 'exists:users,id'],
        ]);

        // Récupérer le développeur
        $developer = User::findOrFail($data['developer_id']);

        // Vérifier que c'est bien un développeur
        if (!$developer->isDeveloper()) {
            return response()->json([
                'message' => "L'utilisateur choisi n'est pas un développeur.",
            ], 422);
        }

        // Vérifier que la tâche n'est pas déjà assignée
        if ($task->status !== Task::STATUS_UNASSIGNED) {
            return response()->json([
                'message' => 'Cette tâche est déjà assignée.',
            ], 422);
        }

        // Vérifier le nombre de tâches actives du développeur
        if ($developer->activeTasksCount() >= Task::MAX_ACTIVE_TASKS_PER_DEV) {
            return response()->json([
                'message' => 'Ce développeur a déjà '
                    . Task::MAX_ACTIVE_TASKS_PER_DEV
                    . ' tâches actives.',
            ], 422);
        }

        // Assigner la tâche
        $task->update([
            'assigned_to' => $developer->id,
            'status' => Task::STATUS_ASSIGNED,
            'assigned_at' => now(),
        ]);

        // Créer le log
        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'assigned_by_lead',
            'note' => "Assignée à {$developer->name} par le lead dev.",
        ]);

        return response()->json([
            'message' => 'Tâche assignée avec succès.',
            'data' => $task->fresh()->load('assignee'),
        ]);
    }

    /**
     * POST /api/v1/tasks/{task}/take
     *
     * Un développeur peut prendre lui-même une tâche
     * non assignée après le délai autorisé.
     */
    public function take(Request $request, Task $task)
    {
        $user = $request->user();

        // Vérifier que l'utilisateur est un développeur
        if (!$user->isDeveloper()) {
            return response()->json([
                'message' => 'Seul un développeur peut prendre une tâche.',
            ], 403);
        }

        // Vérifier que la tâche peut être prise
        if (!$task->canBeSelfTakenByAnyDeveloper()) {
            return response()->json([
                'message' => "Cette tâche n'est pas encore disponible en libre-service. "
                    . 'Elle doit exister depuis '
                    . Task::DAYS_BEFORE_ANY_DEV_CAN_TAKE
                    . ' jours.',
            ], 422);
        }

        // Vérifier le nombre de tâches actives
        if ($user->activeTasksCount() >= Task::MAX_ACTIVE_TASKS_PER_DEV) {
            return response()->json([
                'message' => 'Vous avez déjà '
                    . Task::MAX_ACTIVE_TASKS_PER_DEV
                    . ' tâches actives.',
            ], 422);
        }

        // Assigner la tâche au développeur
        $task->update([
            'assigned_to' => $user->id,
            'status' => Task::STATUS_ASSIGNED,
            'assigned_at' => now(),
        ]);

        // Créer le log
        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'taken_by_dev',
        ]);

        return response()->json([
            'message' => 'Tâche prise avec succès.',
            'data' => $task->fresh()->load('assignee'),
        ]);
    }

    /**
     * POST /api/v1/tasks/{task}/start
     *
     * Le développeur assigné démarre la tâche.
     */
    public function start(Request $request, Task $task)
    {
        $user = $request->user();

        // Vérifier que la tâche appartient au développeur
        if ((int) $task->assigned_to !== (int) $user->id) {
            return response()->json([
                'message' => 'Cette tâche ne vous est pas assignée.',
            ], 403);
        }

        // Vérifier que la tâche n'est pas déjà démarrée
        if ($task->started_at !== null) {
            return response()->json([
                'message' => 'Cette tâche est déjà démarrée.',
            ], 422);
        }

        // Démarrer la tâche
        $task->update([
            'status' => Task::STATUS_IN_PROGRESS,
            'started_at' => now(),
        ]);

        // Créer le log
        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'started',
        ]);

        return response()->json([
            'message' => 'Tâche démarrée avec succès.',
            'data' => $task->fresh(),
        ]);
    }

    /**
     * PATCH /api/v1/tasks/{task}/complete
     *
     * Le développeur assigné termine la tâche.
     */
    public function complete(Request $request, Task $task)
    {
        $user = $request->user();

        // Vérifier que la tâche appartient au développeur
        if ((int) $task->assigned_to !== (int) $user->id) {
            return response()->json([
                'message' => 'Cette tâche ne vous est pas assignée.',
            ], 403);
        }

        // Vérifier que la tâche est en cours
        if ($task->status !== Task::STATUS_IN_PROGRESS) {
            return response()->json([
                'message' => 'Cette tâche doit être en cours avant de pouvoir être terminée.',
            ], 422);
        }

        // Terminer la tâche
        $task->update([
            'status' => Task::STATUS_DONE,
            'completed_at' => now(),
        ]);

        // Créer le log
        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'completed',
        ]);

        return response()->json([
            'message' => 'Tâche terminée avec succès.',
            'data' => $task->fresh(),
        ]);
    }
}