<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Chaque jour à minuit, on vérifie les tâches en retard et on les libère.
Schedule::command('tasks:release-overdue')->daily();
