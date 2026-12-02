<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddRequiredRegistrationTasks extends Migration
{
    public function up()
    {
        $this->forge->addColumn('event_tasks', [
            'required_for_registration' => ['type' => 'BOOLEAN', 'default' => false],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('event_tasks', 'required_for_registration');
    }
}
