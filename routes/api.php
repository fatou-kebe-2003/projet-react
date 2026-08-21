<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GithubController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // ==========================
    // Authentification
    // ==========================

    Route::post('/login', [AuthController::class, 'login']);

    // ==========================
    // Routes protégées par Sanctum
    // ==========================

    Route::middleware('auth:sanctum')->group(function () {

        // Utilisateur connecté
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/change-password', [AuthController::class, 'changePassword']);
        Route::get('/me', [AuthController::class, 'me']);

        // Github
        Route::get('/auth/github/redirect', [GithubController::class, 'redirect']);
        Route::get('/auth/github/callback', [GithubController::class, 'callback']);

        // Routes nécessitant un mot de passe déjà changé
        Route::middleware('force.password.change')->group(function () {

            // ==========================
            // Manager
            // ==========================
            Route::middleware('role:manager')->group(function () {

                Route::get('/users', [UserController::class, 'index']);
                Route::post('/users', [UserController::class, 'store']);
                Route::get('/users/{user}', [UserController::class, 'show']);
                Route::put('/users/{user}', [UserController::class, 'update']);
                Route::delete('/users/{user}', [UserController::class, 'destroy']);

                // Désactiver un utilisateur
                Route::patch('/users/{user}/deactivate', [UserController::class, 'deactivate']);
                Route::patch('/users/{user}/reactivate', [UserController::class, 'reactivate']);

                Route::post('/projects', [ProjectController::class, 'store']);
                Route::patch('/projects/{project}/assign-lead-dev', [ProjectController::class, 'assignLeadDev']);
                Route::patch('/projects/{project}/members', [ProjectController::class, 'syncMembers']);
            });

            // ==========================
            // Projets
            // ==========================
            Route::get('/projects', [ProjectController::class, 'index']);

            // ==========================
            // Tâches
            // ==========================
            Route::get('/projects/{project}/tasks', [TaskController::class, 'index']);
            Route::post('/projects/{project}/tasks', [TaskController::class, 'store']);
            Route::patch('/projects/{project}/tasks/{task}', [TaskController::class, 'update']);

            Route::patch('/tasks/{task}/assign', [TaskController::class, 'assign']);

            Route::post('/tasks/{task}/take', [TaskController::class, 'take']);
            Route::post('/tasks/{task}/start', [TaskController::class, 'start']);
            Route::patch('/tasks/{task}/complete', [TaskController::class, 'complete']);
            Route::patch('/tasks/{task}', [TaskController::class, 'update']);
            

            // Github
            Route::post('/tasks/{task}/create-branch', [GithubController::class, 'createBranch']);
        });
    });
});