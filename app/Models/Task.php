<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;

    public const STATUS_UNASSIGNED = 'unassigned';
    public const STATUS_ASSIGNED = 'assigned';
    public const STATUS_IN_PROGRESS = 'in_progress';
    public const STATUS_DONE = 'done';

    // Règles métier, centralisées ici pour être faciles à changer plus tard
    public const MAX_ACTIVE_TASKS_PER_DEV = 3;
    public const DAYS_BEFORE_ANY_DEV_CAN_TAKE = 3;
    public const DAYS_BEFORE_TASK_IS_LOST = 1; // après la date prévue de démarrage

    protected $fillable = [
        'project_id',
        'created_by',
        'assigned_to',
        'title',
        'description',
        'status',
        'planned_start_date',
        'assigned_at',
        'started_at',
        'completed_at',
        'github_branch',
    ];

    protected function casts(): array
    {
        return [
            'planned_start_date' => 'date',
            'assigned_at' => 'datetime',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    // --- Relations ---

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(TaskLog::class);
    }

    // --- Règles métier ---

    /**
     * Une tâche non assignée peut être prise librement par N'IMPORTE QUEL
     * développeur seulement si elle existe depuis au moins 3 jours.
     * Avant ça, seul le lead dev peut l'assigner manuellement.
     */
    public function canBeSelfTakenByAnyDeveloper(): bool
    {
        return $this->status === self::STATUS_UNASSIGNED
            && $this->created_at->lte(Carbon::now()->subDays(self::DAYS_BEFORE_ANY_DEV_CAN_TAKE));
    }

    /**
     * Une tâche assignée est "perdue" (le dev doit la rendre) si elle n'a pas
     * été démarrée 1 jour après sa date prévue de démarrage.
     */
    public function isOverdueAndUnstarted(): bool
    {
        return in_array($this->status, [self::STATUS_ASSIGNED])
            && $this->started_at === null
            && Carbon::now()->gte(
                Carbon::parse($this->planned_start_date)->addDays(self::DAYS_BEFORE_TASK_IS_LOST)
            );
    }

    /**
     * Remet la tâche dans le pot commun (perdue par le développeur).
     * Elle redevient "unassigned" : le lead dev pourra la réassigner
     * directement, ou n'importe quel dev pourra la reprendre si elle
     * a plus de 3 jours d'existence (règle appliquée automatiquement
     * car on ne touche pas à created_at).
     */
    public function releaseBackToPool(?string $note = null): void
    {
        $this->update([
            'assigned_to' => null,
            'status' => self::STATUS_UNASSIGNED,
            'assigned_at' => null,
        ]);

        $this->logs()->create([
            'user_id' => null,
            'event' => 'expired',
            'note' => $note ?? 'Tâche non démarrée 1 jour après la date prévue, remise dans le pot commun.',
        ]);
    }
}
