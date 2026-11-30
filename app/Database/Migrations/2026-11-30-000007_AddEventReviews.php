<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddEventReviews extends Migration
{
    public function up()
    {
        $this->forge->addColumn('users', [
            'is_admin' => ['type' => 'BOOLEAN', 'default' => false],
        ]);
        $this->db->query("CREATE TABLE event_reviews (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            event_id BIGINT UNSIGNED NOT NULL,
            status VARCHAR(24) NOT NULL DEFAULT 'pending',
            submitted_at DATETIME NOT NULL,
            reviewer_id BIGINT UNSIGNED NULL,
            reviewed_at DATETIME NULL,
            note VARCHAR(1000) NULL,
            INDEX event_review_history (event_id, id),
            INDEX event_review_queue (status, event_id),
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            FOREIGN KEY (reviewer_id) REFERENCES users(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }

    public function down()
    {
        $this->forge->dropTable('event_reviews');
        $this->forge->dropColumn('users', 'is_admin');
    }
}
