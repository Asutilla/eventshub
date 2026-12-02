<?php

namespace App\Models;

use CodeIgniter\Database\BaseConnection;
use DateTimeZone;
use RuntimeException;
use Throwable;

class EventReport
{
    public function forOrganizer(string $eventId, int $organizerId): ?array
    {
        $db = db_connect();
        // Read the report from a single snapshot while the event can still change.
        if (! $db->transException(true)->transBegin()) {
            throw new RuntimeException('Could not start the event report transaction.');
        }
        try {
            $report = $this->readReport($db, $eventId, $organizerId);
            if (! $db->transStatus() || ! $db->transCommit()) {
                throw new RuntimeException('Could not read the event report.');
            }

            return $report;
        } catch (Throwable $error) {
            $db->transRollback();

            throw $error;
        }
    }

    private function readReport(BaseConnection $db, string $eventId, int $organizerId): ?array
    {
        $event = $db->table('events e')
            ->select('e.title, e.date, e.attendees, e.budget_cents, u.name AS organizer')
            ->join('users u', 'u.id = e.organizer_id')
            ->where(['e.id' => $eventId, 'e.organizer_id' => $organizerId, 'e.removed_at' => null])
            ->get()->getRowArray();
        if ($event === null) {
            return null;
        }

        $tasks = $db->table('event_tasks')
            ->select("COUNT(*) AS total, COUNT(CASE WHEN status = 'Completed' THEN 1 END) AS completed,
                COALESCE(SUM(budget_cents), 0) AS allocated_cents", false)
            ->where('event_id', $eventId)->get()->getRowArray();
        $requirements = $db->table('event_requirements')
            ->select('COUNT(*) AS total, COUNT(CASE WHEN done <> 0 THEN 1 END) AS completed', false)
            ->where('event_id', $eventId)->get()->getRowArray();
        $team = $db->table('event_tasks t')
            ->distinct()->select('u.id, u.name')
            ->join('task_assignees a', 'a.task_id = t.id')
            ->join('users u', 'u.id = a.user_id')
            ->where('t.event_id', $eventId)->where('u.id !=', $organizerId)
            ->orderBy('u.name')->orderBy('u.id')->get()->getResultArray();

        // Check-ins are stored in UTC; the scheduled event date is local.
        $dayStart = EventDiscovery::scheduledStart($event['date'], '00:00');
        $utc = new DateTimeZone('UTC');
        $attendance = $db->query(
            'SELECT COUNT(*) AS registered,
                COUNT(CASE WHEN checked_in_at >= ? AND checked_in_at < ? THEN 1 END) AS attended
            FROM event_registrations WHERE event_id = ?',
            [
                $dayStart->setTimezone($utc)->format('Y-m-d H:i:s'),
                $dayStart->modify('tomorrow')->setTimezone($utc)->format('Y-m-d H:i:s'),
                $eventId,
            ]
        )->getRowArray();

        return compact('event', 'team', 'tasks', 'requirements', 'attendance');
    }
}
