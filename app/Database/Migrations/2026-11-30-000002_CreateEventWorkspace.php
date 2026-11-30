<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateEventWorkspace extends Migration
{
    public function up()
    {
        $tables = [
            'events' => "
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                organizer_id BIGINT UNSIGNED NOT NULL,
                request_key VARCHAR(64) NOT NULL,
                title VARCHAR(255) NOT NULL, description TEXT NOT NULL, category VARCHAR(80) NOT NULL,
                date DATE NOT NULL, start_time TIME NOT NULL, end_time TIME NULL,
                venue VARCHAR(255) NOT NULL, attendees INT UNSIGNED NOT NULL, budget_cents BIGINT UNSIGNED NOT NULL,
                status VARCHAR(32) NOT NULL DEFAULT 'Planning', created_at DATETIME NOT NULL,
                UNIQUE (organizer_id, request_key), FOREIGN KEY (organizer_id) REFERENCES users(id)",
            'event_requirements' => "
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, event_id BIGINT UNSIGNED NOT NULL,
                catalog_id VARCHAR(100) NOT NULL, name VARCHAR(255) NOT NULL, description TEXT NOT NULL,
                cost_cents BIGINT UNSIGNED NOT NULL, deadline DATE NULL, done BOOLEAN NOT NULL DEFAULT FALSE,
                FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE",
            'event_tasks' => "
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, event_id BIGINT UNSIGNED NOT NULL,
                requirement_id BIGINT UNSIGNED NULL, title VARCHAR(255) NOT NULL, description TEXT NOT NULL,
                due_date DATE NULL, budget_cents BIGINT UNSIGNED NOT NULL, instructions TEXT NOT NULL,
                status VARCHAR(16) NOT NULL DEFAULT 'Todo',
                FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                FOREIGN KEY (requirement_id) REFERENCES event_requirements(id) ON DELETE SET NULL",
            'task_assignees' => "
                task_id BIGINT UNSIGNED NOT NULL, user_id BIGINT UNSIGNED NOT NULL,
                PRIMARY KEY (task_id, user_id), FOREIGN KEY (task_id) REFERENCES event_tasks(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)",
            'event_registrations' => "
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, event_id BIGINT UNSIGNED NOT NULL,
                name VARCHAR(100) NOT NULL, token CHAR(48) NOT NULL UNIQUE,
                checked_in_at DATETIME NULL, check_in_method VARCHAR(8) NULL,
                FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE",
        ];
        foreach ($tables as $name => $columns) {
            $this->db->query("CREATE TABLE IF NOT EXISTS {$name} ({$columns}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        }
    }

    public function down()
    {
        foreach (['event_registrations', 'task_assignees', 'event_tasks', 'event_requirements', 'events'] as $name) {
            $this->forge->dropTable($name, true);
        }
    }
}
