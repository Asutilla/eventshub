<?php

namespace App\Models;

use RuntimeException;
use Throwable;

class EventAssistantLimit
{
    private const DAILY_LIMIT = 30;

    private const MINUTE_LIMIT = 3;
    private const WINDOW_MS = 60000;

    /** Reserve a request across all sessions. Return the active limit, if any. */
    public function reserve(int $userId): ?array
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
            $nowMs = (int) floor(microtime(true) * 1000);
            $now = intdiv($nowMs, 1000);
            $day = gmdate('Y-m-d', $now);
            $count = $row['usage_date'] === $day ? (int) $row['request_count'] : 0;
            $recent = array_values(array_filter(json_decode($row['recent_requests'] ?? '[]', true, flags: JSON_THROW_ON_ERROR),
                static fn (int $request): bool => $request > $nowMs - self::WINDOW_MS));
            $limit = null;
            if ($count >= self::DAILY_LIMIT) {
                $limit = ['limit' => 'day', 'retryAfter' => 86400 - $now % 86400];
            } elseif (count($recent) >= self::MINUTE_LIMIT) {
                $limit = ['limit' => 'minute', 'retryAfter' => (int) ceil(($recent[0] + self::WINDOW_MS - $nowMs) / 1000)];
            } else {
                $recent[] = $nowMs;
                $db->table('event_assistant_limits')->where('user_id', $userId)
                    ->update(['usage_date' => $day, 'request_count' => $count + 1, 'recent_requests' => json_encode($recent, JSON_THROW_ON_ERROR)]);
            }
            if (! $db->transStatus() || ! $db->transCommit()) {
                throw new RuntimeException('Could not reserve an assistant request.');
            }
        } catch (Throwable $error) {
            $db->transRollback();
            throw $error;
        }

        return $limit;
    }
}
