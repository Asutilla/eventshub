<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAssistantMinuteLimit extends Migration
{
    public function up()
    {
        $this->forge->addColumn('event_assistant_limits', [
            'recent_requests' => ['type' => 'VARCHAR', 'constraint' => 64, 'null' => true],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('event_assistant_limits', 'recent_requests');
    }
}
