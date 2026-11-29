<?php

namespace App\Models;

/** Read the records used by the event list, schedule, and workspace together. */
class EventWorkspace
{
    private const ACCESS = '(e.organizer_id=? OR EXISTS (SELECT 1 FROM event_tasks t
        JOIN task_assignees a ON a.task_id=t.id WHERE t.event_id=e.id AND a.user_id=?))';

    public static function listedEvents(array $workspace): array
    {
        $events = [];
        foreach ($workspace['publicEvents'] as $event) {
            $events[$event['id']] = $event + ['workspaceAccess' => false];
        }
        foreach ($workspace['events'] as $event) {
            $events[$event['id']] = $event + ['workspaceAccess' => true];
        }
        usort($events, static fn (array $a, array $b): int =>
            [$a['date'], $a['startTime'], $a['id']] <=> [$b['date'], $b['startTime'], $b['id']]);

        return $events;
    }

    public function canAccess(string $eventId, int $userId): bool
    {
        return $userId > 0 && db_connect()->query(
            'SELECT 1 FROM events e WHERE e.id=? AND ' . self::ACCESS,
            [$eventId, $userId, $userId]
        )->getNumRows() > 0;
    }

    public function forUser(?int $userId): array
    {
        $state = ['events' => [], 'tasks' => [], 'requirements' => [], 'members' => [], 'registrations' => [], 'checkIns' => [],
            'publicEvents' => (new EventDiscovery())->upcoming()];
        if (! $userId) {
            return $state;
        }
        $db = db_connect();
        $events = $db->query("SELECT e.id, e.title, e.description, e.category, e.date, e.venue, e.attendees,
                e.budget_cents AS budgetCents, e.status, e.created_at AS createdAt, e.registration_status AS registrationStatus,
                e.start_time AS startTime, COALESCE(TIME_FORMAT(e.end_time, '%H:%i'), '') AS endTime,
                CONCAT('db-user-', u.id) AS createdByUserId, u.name AS organizer
            FROM events e JOIN users u ON u.id=e.organizer_id
            WHERE " . self::ACCESS . " ORDER BY e.date, e.start_time, e.id", [$userId, $userId])->getResultArray();
        $me = $db->table('users')->select('id, name')->where('id', $userId)->get()->getRowArray();
        $members = [];
        if ($me) {
            $key = 'db-user-' . $me['id'];
            $members[$key] = ['id' => $key, 'name' => $me['name']];
        }
        $owned = [];
        foreach ($events as $event) {
            $event['id'] = (string) $event['id'];
            $event['startTimestamp'] = EventDiscovery::scheduledStart($event['date'], $event['startTime'])->getTimestamp();
            $event['startTime'] = substr($event['startTime'], 0, 5);
            $event['registrationCanOpen'] = $event['startTimestamp'] > time();
            $owner = $event['createdByUserId'];
            $members[$owner] = ['id' => $owner, 'name' => $event['organizer']];
            $state['events'][] = $event;
            if ($owner === 'db-user-' . $userId) {
                $owned[] = $event['id'];
            }
        }
        if ($events) {
            $ids = array_column($events, 'id');
            $tasks = $db->table('event_tasks')->select('id, event_id AS eventId, requirement_id AS requirementId, title, description,
                due_date AS dueDate, budget_cents AS budgetCents, instructions, status')->whereIn('event_id', $ids)->orderBy('id')->get()->getResultArray();
            $assigned = [];
            if ($tasks) {
                $rows = $db->table('task_assignees a')->select('a.task_id, u.id, u.name')->join('users u', 'u.id=a.user_id')
                    ->whereIn('a.task_id', array_column($tasks, 'id'))->orderBy('u.name')->get()->getResultArray();
                foreach ($rows as $row) {
                    $key = 'db-user-' . $row['id'];
                    $members[$key] = ['id' => $key, 'name' => $row['name']];
                    $assigned[$row['task_id']][] = $key;
                }
            }
            foreach ($tasks as $task) {
                $task['id'] = (string) $task['id'];
                $task['eventId'] = (string) $task['eventId'];
                $task['assigneeIds'] = $assigned[$task['id']] ?? [];
                $state['tasks'][] = $task;
            }
            $requirements = $db->table('event_requirements')->select('id, event_id AS eventId, catalog_id AS catalogId, name,
                description, cost_cents AS costCents, deadline, done')->whereIn('event_id', $ids)->orderBy('id')->get()->getResultArray();
            foreach ($requirements as $row) {
                $row['id'] = (string) $row['id'];
                $row['eventId'] = (string) $row['eventId'];
                $row['done'] = (bool) $row['done'];
                $state['requirements'][] = $row;
            }
        }
        if ($owned) {
            $rows = $db->table('event_registrations')->whereIn('event_id', $owned)->get()->getResultArray();
            foreach ($rows as $row) {
                $id = (string) $row['id'];
                $eventId = (string) $row['event_id'];
                $state['registrations'][] = ['id' => $id, 'eventId' => $eventId, 'name' => $row['name'], 'token' => $row['token']];
                if ($row['checked_in_at'] !== null) {
                    $state['checkIns'][] = ['id' => $id, 'registrationId' => $id, 'eventId' => $eventId,
                        'method' => $row['check_in_method'], 'checkedInAt' => str_replace(' ', 'T', $row['checked_in_at']) . 'Z'];
                }
            }
        }
        $state['members'] = array_values($members);
        return $state;
    }
}
