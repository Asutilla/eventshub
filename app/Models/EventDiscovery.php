<?php

namespace App\Models;

use CodeIgniter\Database\BaseBuilder;
use DateTimeImmutable;
use DateTimeZone;

/** The event information available outside the organizer's workspace. */
class EventDiscovery
{
    public function active(): array
    {
        $now = self::now();
        $events = $this->published()
            ->where('archived_at', null)
            ->groupStart()
                ->where('date >', $now->format('Y-m-d'))
                ->orGroupStart()->where('date', $now->format('Y-m-d'))
                    ->groupStart()->where('end_time', null)->orWhere('end_time >', $now->format('H:i:s'))->groupEnd()
                ->groupEnd()
            ->groupEnd()
            ->orderBy('date')->orderBy('start_time')->get()->getResultArray();

        return array_map(fn (array $event): array => $this->format($event, $now), $events);
    }

    public function find(string $eventId): ?array
    {
        $event = $this->published()->where('id', $eventId)->where('removed_at', null)->get()->getRowArray();

        return $event ? $this->format($event, self::now()) : null;
    }

    public function isRegistered(string $eventId, int $userId): bool
    {
        return db_connect()->table('event_registrations')->where(['event_id' => $eventId, 'user_id' => $userId])->countAllResults() > 0;
    }

    public function registeredEventIds(int $userId, array $eventIds): array
    {
        if ($userId <= 0 || $eventIds === []) {
            return [];
        }

        $rows = db_connect()->table('event_registrations')->select('event_id')
            ->where('user_id', $userId)->whereIn('event_id', $eventIds)->get()->getResultArray();

        return array_map('strval', array_column($rows, 'event_id'));
    }

    public static function scheduledStart(string $date, string $time): DateTimeImmutable
    {
        return new DateTimeImmutable($date . ' ' . $time, new DateTimeZone(config('App')->appTimezone));
    }

    public static function hasStarted(array $event): bool
    {
        return self::scheduledStart($event['date'], $event['start_time'])->getTimestamp() <= time();
    }

    public static function scheduledEnd(string $date, ?string $time): DateTimeImmutable
    {
        return $time === null || $time === ''
            ? self::scheduledStart($date, '00:00')->modify('+1 day')
            : self::scheduledStart($date, $time);
    }

    private static function now(): DateTimeImmutable
    {
        return new DateTimeImmutable('now', new DateTimeZone(config('App')->appTimezone));
    }

    private function published(): BaseBuilder
    {
        return db_connect()->table('events')
            ->select('id, title, description, category, date, start_time, end_time, venue, registration_status, archived_at')
            ->where('removed_at', null)
            ->whereIn('registration_status', ['open', 'closed']);
    }

    private function format(array $event, DateTimeImmutable $now): array
    {
        $startTimestamp = self::scheduledStart($event['date'], $event['start_time'])->getTimestamp();
        $started = $startTimestamp <= $now->getTimestamp();
        $archived = $event['archived_at'] !== null;

        return [
            'id' => (string) $event['id'],
            'title' => $event['title'],
            'description' => $event['description'],
            'category' => $event['category'],
            'date' => $event['date'],
            'startTime' => substr($event['start_time'], 0, 5),
            'startTimestamp' => $startTimestamp,
            'endTime' => substr($event['end_time'] ?? '', 0, 5),
            'venue' => $event['venue'],
            'archived' => $archived,
            'inProgress' => ! $archived && $started && self::scheduledEnd($event['date'], $event['end_time']) > $now,
            'registrationOpen' => ! $archived && ! $started && $event['registration_status'] === 'open',
        ];
    }
}
