<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAutomaticEventArchives extends Migration
{
    public function up()
    {
        $this->forge->addColumn('events', [
            'auto_archive_exempt' => ['type' => 'TINYINT', 'unsigned' => true, 'default' => 0],
        ]);
        $this->forge->addKey(['archived_at', 'auto_archive_exempt', 'date', 'end_time'], false, false, 'events_auto_archive');
        $this->forge->processIndexes('events');
    }

    public function down()
    {
        $this->forge->dropKey('events', 'events_auto_archive');
        $this->forge->dropColumn('events', 'auto_archive_exempt');
    }
}
