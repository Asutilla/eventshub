<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddEventSelfRegistration extends Migration
{
    public function up()
    {
        $this->db->query("ALTER TABLE events
            ADD registration_status VARCHAR(8) NOT NULL DEFAULT 'private',
            ADD INDEX public_event_schedule (date, start_time)");
        $this->db->query('ALTER TABLE event_registrations
            ADD user_id BIGINT UNSIGNED NULL,
            ADD CONSTRAINT registration_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
            ADD UNIQUE KEY registration_user_event (user_id, event_id)');
    }

    public function down()
    {
        $this->db->query('ALTER TABLE event_registrations DROP FOREIGN KEY registration_user_fk,
            DROP INDEX registration_user_event, DROP COLUMN user_id');
        $this->db->query('ALTER TABLE events DROP INDEX public_event_schedule, DROP COLUMN registration_status');
    }
}
