<?php

namespace App\Commands;

use App\Models\EventArchive;
use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

class ArchiveEndedEvents extends BaseCommand
{
    protected $group = 'EventsHub';
    protected $name = 'events:archive-ended';
    protected $description = 'Move events that have reached their scheduled end to Archived.';

    public function run(array $params): int
    {
        $count = (new EventArchive())->archiveEnded();
        CLI::write("Events archived: {$count}");

        return EXIT_SUCCESS;
    }
}
