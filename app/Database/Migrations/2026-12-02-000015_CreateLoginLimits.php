<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateLoginLimits extends Migration
{
    public function up()
    {
        $this->db->query('CREATE TABLE login_limits (
            bucket CHAR(64) CHARACTER SET ascii PRIMARY KEY,
            failures INT UNSIGNED NOT NULL DEFAULT 0,
            expires_at BIGINT UNSIGNED NOT NULL,
            INDEX (expires_at)
        ) ENGINE=InnoDB');
    }

    public function down()
    {
        $this->forge->dropTable('login_limits');
    }
}
