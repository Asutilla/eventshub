<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;
use RuntimeException;

class AddRemovedEventHistory extends Migration
{
    public function up()
    {
        $this->forge->addColumn('events', [
            'removed_at' => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey(['removed_at', 'id'], false, false, 'events_removed_history');
        $this->forge->processIndexes('events');
    }

    public function down()
    {
        if ($this->db->table('events')->where('removed_at IS NOT NULL', null, false)->countAllResults() > 0) {
            throw new RuntimeException('Restore or permanently purge removed event records before rolling back this migration.');
        }
        $this->forge->dropKey('events', 'events_removed_history');
        $this->forge->dropColumn('events', 'removed_at');
    }
}
