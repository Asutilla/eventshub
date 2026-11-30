<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddEventApprovalExemption extends Migration
{
    public function up()
    {
        $this->forge->addColumn('events', [
            'approval_exempt' => ['type' => 'BOOLEAN', 'default' => false],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('events', 'approval_exempt');
    }
}
