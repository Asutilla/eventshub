<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateEventPlanCoverage extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'requirement_id' => ['type' => 'BIGINT', 'unsigned' => true],
            'task_id'        => ['type' => 'BIGINT', 'unsigned' => true],
        ]);
        $this->forge->addPrimaryKey('requirement_id');
        $this->forge->addForeignKey('requirement_id', 'event_requirements', 'id', '', 'CASCADE');
        $this->forge->addForeignKey('task_id', 'event_tasks', 'id', '', 'CASCADE');
        $this->forge->createTable('event_plan_coverage');
    }

    public function down()
    {
        $this->forge->dropTable('event_plan_coverage');
    }
}
