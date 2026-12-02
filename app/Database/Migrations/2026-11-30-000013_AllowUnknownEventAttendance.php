<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;
use RuntimeException;

class AllowUnknownEventAttendance extends Migration
{
    public function up()
    {
        $this->db->query('ALTER TABLE events MODIFY attendees INT UNSIGNED NULL');
    }

    public function down()
    {
        if ($this->db->table('events')->where('attendees', null)->countAllResults() > 0) {
            throw new RuntimeException('Set an expected attendance for events with an unspecified headcount before rolling back.');
        }
        $this->db->query('ALTER TABLE events MODIFY attendees INT UNSIGNED NOT NULL');
    }
}
