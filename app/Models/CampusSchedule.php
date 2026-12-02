<?php

namespace App\Models;

use CodeIgniter\Database\BaseConnection;

/** Bookings visible to campus administrators for schedule and venue checks. */
class CampusSchedule
{
    public function __construct(private BaseConnection $db)
    {
    }

    public function between(string $from, ?string $through = null): array
    {
        $query = $this->db->table('events e')
            ->select('e.id AS event_id, e.title, e.date, e.start_time, e.end_time, e.venue, e.organizer_id,
                e.registration_status, e.approval_exempt, u.name AS organizer, r.id AS review_id, r.status AS review_status')
            ->join('users u', 'u.id=e.organizer_id')
            ->join('event_reviews r', 'r.id=(SELECT id FROM event_reviews WHERE event_id=e.id ORDER BY id DESC LIMIT 1)', 'left', false)
            ->where('e.archived_at', null)->where('e.removed_at', null)->where('e.date >=', $from)
            ->groupStart()->whereIn('r.status', ['pending', 'approved'])
                ->orWhere('e.approval_exempt', 1)
                ->orWhereIn('e.registration_status', ['open', 'closed'])->groupEnd();
        if ($through !== null) {
            $query->where('e.date <=', $through);
        }

        $events = $query->orderBy('e.date')->orderBy('e.start_time')->orderBy('e.id')->get()->getResultArray();
        foreach ($events as &$event) {
            $event['schedule_status'] = match (true) {
                $event['registration_status'] !== 'private' => 'published',
                (bool) $event['approval_exempt'] => EventReview::EXEMPT,
                $event['review_status'] === 'pending' => 'pending',
                default => 'approved',
            };
        }
        unset($event);

        return $events;
    }

    /** Read bookings in date/start order and return each conflicting pair once. */
    public static function conflicts(array $events): array
    {
        $bookings = [];
        foreach ($events as $event) {
            $venue = mb_strtolower(trim(preg_replace('/\s+/u', ' ', $event['venue'])));
            if ($venue !== '') {
                $bookings[$event['date']][$venue][] = $event;
            }
        }

        $pairs = [];
        foreach ($bookings as $venues) {
            foreach ($venues as $eventsAtVenue) {
                $count = count($eventsAtVenue);
                foreach ($eventsAtVenue as $index => $earlier) {
                    for ($next = $index + 1; $next < $count; $next++) {
                        $later = $eventsAtVenue[$next];
                        // With no end time, only the known start can overlap another booking.
                        if ($later['start_time'] !== $earlier['start_time']
                            && ($earlier['end_time'] === null || $later['start_time'] >= $earlier['end_time'])) {
                            break;
                        }
                        $pairs[] = [$earlier, $later];
                    }
                }
            }
        }

        usort($pairs, static fn (array $a, array $b): int =>
            [$a[0]['date'], $a[1]['start_time'], $a[0]['event_id'], $a[1]['event_id']]
            <=> [$b[0]['date'], $b[1]['start_time'], $b[0]['event_id'], $b[1]['event_id']]);

        return $pairs;
    }

    public static function conflictsByEvent(array $pairs): array
    {
        $conflicts = [];
        foreach ($pairs as [$earlier, $later]) {
            $conflicts[$earlier['event_id']][] = $later;
            $conflicts[$later['event_id']][] = $earlier;
        }

        return $conflicts;
    }

    public static function timeLabel(array $event): string
    {
        $start = EventDiscovery::scheduledStart($event['date'], $event['start_time'])->format('g:i A');

        return $event['end_time'] === null
            ? $start . ' (end time not set)'
            : $start . ' – ' . EventDiscovery::scheduledEnd($event['date'], $event['end_time'])->format('g:i A');
    }
}
