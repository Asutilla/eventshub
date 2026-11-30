<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateEventAssistantLimits extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'user_id'      => ['type' => 'BIGINT', 'unsigned' => true],
            'usage_date'   => ['type' => 'DATE'],
            'request_count' => ['type' => 'SMALLINT', 'unsigned' => true],
        ]);
        $this->forge->addPrimaryKey('user_id');
        $this->forge->addForeignKey('user_id', 'users', 'id', '', 'CASCADE');
        $this->forge->createTable('event_assistant_limits', true, ['ENGINE' => 'InnoDB']);
    }

    public function down()
    {
        $this->forge->dropTable('event_assistant_limits', true);
    }
}
