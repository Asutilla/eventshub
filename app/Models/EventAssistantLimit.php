<?php

namespace App\Models;

use RuntimeException;
use Throwable;

class EventAssistantLimit
{
    private const DAILY_LIMIT = 30;

    /** Reserve a request across all sessions for this account. Returns seconds until reset, or zero. */
    public function reserve(int $userId): int
    {
        $db = db_connect();
        $db->transException(true)->transBegin();
        try {
            // The upsert serializes concurrent requests, including the first one for this user.
            $db->query(
                'INSERT INTO event_assistant_limits (user_id, usage_date, request_count) VALUES (?, UTC_DATE(), 0)
                 ON DUPLICATE KEY UPDATE user_id = user_id',
                [$userId]
            );
            $row = $db->table('event_assistant_limits')->where('user_id', $userId)->get()->getRowArray();
            $now = time();
            $day = gmdate('Y-m-d', $now);
            $count = $row['usage_date'] === $day ? (int) $row['request_count'] : 0;
            $retry = $count >= self::DAILY_LIMIT ? 86400 - $now % 86400 : 0;
            if ($retry === 0) {
                $db->table('event_assistant_limits')->where('user_id', $userId)
                    ->update(['usage_date' => $day, 'request_count' => $count + 1]);
            }
            if (! $db->transStatus() || ! $db->transCommit()) {
                throw new RuntimeException('Could not reserve an assistant request.');
            }
        } catch (Throwable $error) {
            $db->transRollback();
            throw $error;
        }

        return $retry;
    }
}
