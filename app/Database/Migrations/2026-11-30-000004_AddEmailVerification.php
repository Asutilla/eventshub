<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddEmailVerification extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'recipient_key' => ['type' => 'CHAR', 'constraint' => 64],
            'send_times'    => ['type' => 'JSON'],
        ]);
        $this->forge->addPrimaryKey('recipient_key');
        $this->forge->createTable('verification_email_limits', true, ['ENGINE' => 'InnoDB']);

        if (! $this->db->fieldExists('email_verified_at', 'users')) {
            $this->forge->addColumn('users', [
                'email_verified_at' => ['type' => 'DATETIME', 'null' => true],
            ]);
        }
    }

    public function down()
    {
        $this->forge->dropColumn('users', 'email_verified_at');
        $this->forge->dropTable('verification_email_limits', true);
    }
}
