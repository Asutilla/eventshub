<?php

namespace App\Models;

use DateTimeImmutable;
use DateTimeZone;
use RuntimeException;

class EventArchive
{
    public function archiveEnded(): int
    {
        $db = db_connect();
        $now = new DateTimeImmutable('now', new DateTimeZone(config('App')->appTimezone));
        $today = $now->format('Y-m-d');
        $events = $db->table('events')->where(['archived_at' => null, 'removed_at' => null, 'auto_archive_exempt' => 0])
            ->groupStart()
                ->where('date <', $today)
                ->orGroupStart()->where('date', $today)->where('end_time <=', $now->format('H:i:s'))->groupEnd()
            ->groupEnd();

        if (! $events->set('archived_at', gmdate('Y-m-d H:i:s', $now->getTimestamp()))
            ->set('registration_status', "CASE WHEN registration_status = 'open' THEN 'closed' ELSE registration_status END", false)
            ->update()) {
            throw new RuntimeException('Could not automatically archive finished events.');
        }

        return $db->affectedRows();
    }
}
