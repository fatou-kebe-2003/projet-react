<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    // Constantes pour éviter les fautes de frappe sur les rôles
    public const ROLE_MANAGER = 'manager';
    public const ROLE_LEAD_DEV = 'lead_dev';
    public const ROLE_DEVELOPER = 'developer';

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'must_change_password',
        'is_active',
        'github_id',
        'github_username',
        'github_token',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'github_token', // on ne renvoie jamais le token dans les réponses JSON
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'must_change_password' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    // --- Relations ---

    public function projectsAsLeadDev(): HasMany
    {
        return $this->hasMany(Project::class, 'lead_dev_id');
    }

    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class);
    }

    public function tasksAssigned(): HasMany
    {
        return $this->hasMany(Task::class, 'assigned_to');
    }

    public function tasksCreated(): HasMany
    {
        return $this->hasMany(Task::class, 'created_by');
    }

    // --- Helpers de rôle (à utiliser partout au lieu de comparer $user->role == '...') ---

    public function isManager(): bool
    {
        return $this->role === self::ROLE_MANAGER;
    }

    public function isLeadDev(): bool
    {
        return $this->role === self::ROLE_LEAD_DEV;
    }

    public function isDeveloper(): bool
    {
        return $this->role === self::ROLE_DEVELOPER;
    }

    /**
     * Nombre de tâches que ce développeur a actuellement "en main"
     * (assignée mais pas commencée, ou en cours).
     * Utilisé pour appliquer la règle des 3 tâches maximum.
     */
    public function activeTasksCount(): int
    {
        return $this->tasksAssigned()
            ->whereIn('status', [Task::STATUS_ASSIGNED, Task::STATUS_IN_PROGRESS])
            ->count();
    }
}
