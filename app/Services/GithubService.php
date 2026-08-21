<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Petit service pour parler à l'API REST de GitHub avec le token
 * de l'utilisateur connecté (récupéré via Socialite lors du OAuth).
 *
 * Doc utilisée : https://docs.github.com/en/rest/git/refs
 */
class GithubService
{
    public function __construct(private string $token)
    {
    }

    private function client()
    {
        return Http::withToken($this->token)
            ->withHeaders(['Accept' => 'application/vnd.github+json'])
            ->baseUrl('https://api.github.com');
    }

    /**
     * Récupère le SHA du dernier commit de la branche par défaut (souvent "main").
     */
    public function getDefaultBranchSha(string $repo, string $defaultBranch = 'main'): string
    {
        $response = $this->client()->get("/repos/{$repo}/git/ref/heads/{$defaultBranch}");

        if ($response->failed()) {
            throw new \RuntimeException(
                "Impossible de récupérer la branche '{$defaultBranch}' du dépôt {$repo} : " . $response->body()
            );
        }

        return $response->json('object.sha');
    }

    /**
     * Crée une nouvelle branche à partir de la branche par défaut,
     * avec un nom généré depuis le titre de la tâche.
     * Retourne le nom exact de la branche créée.
     */
    public function createBranchFromTask(string $repo, int $taskId, string $taskTitle, string $defaultBranch = 'main'): string
    {
        $sha = $this->getDefaultBranchSha($repo, $defaultBranch);

        $branchName = 'task-' . $taskId . '-' . Str::slug($taskTitle);

        $response = $this->client()->post("/repos/{$repo}/git/refs", [
            'ref' => "refs/heads/{$branchName}",
            'sha' => $sha,
        ]);

        if ($response->failed()) {
            throw new \RuntimeException(
                "Impossible de créer la branche '{$branchName}' sur {$repo} : " . $response->body()
            );
        }

        return $branchName;
    }
}
