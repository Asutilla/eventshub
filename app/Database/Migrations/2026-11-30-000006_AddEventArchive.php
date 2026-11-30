<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddEventArchive extends Migration
{
    public function up()
    {
        $this->forge->addColumn('events', [
            'archived_at' => ['type' => 'DATETIME', 'null' => true],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('events', 'archived_at');
    }
}
