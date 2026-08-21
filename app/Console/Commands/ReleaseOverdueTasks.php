<?php

namespace App\Console\Commands;

use App\Models\Task;
use Illuminate\Console\Command;

class ReleaseOverdueTasks extends Command
{
    /**
     * Doit correspondre exactement à ce que routes/console.php appelle :
     * Schedule::command('tasks:release-overdue')->daily();
     */
    protected $signature = 'tasks:release-overdue';

    protected $description = "Libère les tâches assignées mais non démarrées, 1 jour après leur date de démarrage prévue";

    public function handle(): int
    {
        $tasks = Task::where('status', Task::STATUS_ASSIGNED)
            ->whereNull('started_at')
            ->get()
            ->filter(fn (Task $task) => $task->isOverdueAndUnstarted());

        foreach ($tasks as $task) {
            $task->releaseBackToPool();
            $this->info("Tâche #{$task->id} ({$task->title}) libérée.");
        }

        $this->info($tasks->count() . ' tâche(s) libérée(s).');

        return self::SUCCESS;
    }
}
