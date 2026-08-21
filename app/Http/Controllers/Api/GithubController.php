<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Services\GithubService;
use Illuminate\Http\Request;
use Laravel\Socialite\Facades\Socialite;

class GithubController extends Controller
{
    /**
     * GET /api/auth/github/redirect
     * Renvoie l'URL vers laquelle rediriger l'utilisateur pour connecter son GitHub.
     * (Le frontend redirige lui-meme l'utilisateur vers cette URL.)
     */
    public function redirect()
    {
        $url = Socialite::driver('github')
            ->scopes(['repo']) // necessaire pour creer des branches sur des repos privés
            ->stateless()
            ->redirect()
            ->getTargetUrl();

        return response()->json(['url' => $url]);
    }

    /**
     * GET /api/auth/github/callback
     * GitHub redirige ici après autorisation. On lie le compte GitHub
     * à l'utilisateur Laravel actuellement connecté.
     */
    public function callback(Request $request)
    {
        $githubUser = Socialite::driver('github')->stateless()->user();

        $user = $request->user();

        $user->update([
            'github_id' => $githubUser->getId(),
            'github_username' => $githubUser->getNickname(),
            'github_token' => encrypt($githubUser->token),
        ]);

        return response()->json([
            'message' => 'Compte GitHub connecté avec succès.',
            'github_username' => $user->github_username,
        ]);
    }

    /**
     * POST /api/tasks/{task}/create-branch
     * Crée une branche GitHub à partir de la tâche, dans le dépôt du projet.
     * Marque aussi la tâche comme démarrée si ce n'est pas déjà fait.
     */
    public function createBranch(Request $request, Task $task)
    {
        $user = $request->user();

        if ($task->assigned_to !== $user->id) {
            return response()->json(['message' => 'Cette tâche ne vous est pas assignée.'], 403);
        }

        if (! $user->github_token) {
            return response()->json(['message' => 'Vous devez d\'abord connecter votre compte GitHub.'], 422);
        }

        $repo = $task->project->github_repo;

        if (! $repo) {
            return response()->json(['message' => 'Aucun dépôt GitHub n\'est lié à ce projet.'], 422);
        }

        $github = new GithubService(decrypt($user->github_token));

        try {
            $branchName = $github->createBranchFromTask($repo, $task->id, $task->title);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }

        $task->update(['github_branch' => $branchName]);

        // Créer une branche compte comme démarrer le travail
        if ($task->started_at === null) {
            $task->update(['status' => Task::STATUS_IN_PROGRESS, 'started_at' => now()]);
        }

        $task->logs()->create([
            'user_id' => $user->id,
            'event' => 'github_branch_created',
            'note' => $branchName,
        ]);

        return response()->json([
            'message' => 'Branche créée avec succès.',
            'branch' => $branchName,
            'task' => $task,
        ]);
    }
}
