<?php

namespace App\Models;

use DateTimeImmutable;

/** Build the date range and group visible events for the calendar view. */
class EventCalendar
{
    public function page(array $workspace, array $query, DateTimeImmutable $today): array
    {
        $calendar = $this->range($query, $today);
        foreach (EventWorkspace::listedEvents($workspace) as $event) {
            if (isset($calendar['days'][$event['date']])) {
                $calendar['days'][$event['date']]['events'][] = $event;
            }
        }

        return $calendar;
    }

    public function range(array $query, DateTimeImmutable $today): array
    {
        $date = $query['date'] ?? null;
        $selected = is_string($date) && preg_match('/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/D', $date)
            ? DateTimeImmutable::createFromFormat('!Y-m-d', $date, $today->getTimezone())
            : false;
        if (! $selected || $selected->format('Y-m-d') !== $date) {
            $selected = $today;
        }
        $week = ($query['view'] ?? null) === 'week';
        $first = $week ? $selected : $selected->modify('first day of this month');
        $start = $first->modify('-' . $first->format('w') . ' days');
        $days = [];
        for ($offset = 0; $offset < ($week ? 7 : 42); $offset++) {
            $day = $start->modify("+{$offset} days");
            $days[$day->format('Y-m-d')] = ['date' => $day, 'events' => []];
        }
        $previous = $week ? $selected->modify('-7 days') : $first->modify('-1 month');
        $next = $week ? $selected->modify('+7 days') : $first->modify('+1 month');

        return compact('days', 'selected', 'today', 'week', 'previous', 'next');
    }
}
