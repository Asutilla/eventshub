<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAccountProfileDetails extends Migration
{
    public function up()
    {
        $this->forge->addColumn('users', [
            'gender' => ['type' => 'VARCHAR', 'constraint' => 80, 'null' => true],
        ]);

        $this->forge->addField([
            'user_id' => ['type' => 'BIGINT', 'unsigned' => true],
            'version' => ['type' => 'CHAR', 'constraint' => 64],
            'image'   => ['type' => 'MEDIUMBLOB'],
        ]);
        $this->forge->addPrimaryKey('user_id');
        $this->forge->addForeignKey('user_id', 'users', 'id', '', 'CASCADE');
        $this->forge->createTable('user_profile_photos');
    }

    public function down()
    {
        $this->forge->dropTable('user_profile_photos');
        $this->forge->dropColumn('users', 'gender');
    }
}
