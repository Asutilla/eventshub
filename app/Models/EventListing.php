<?php

namespace App\Models;

/** Build the browse page from the same access-scoped snapshot as the event workspace. */
class EventListing
{
    public function page(array $workspace, array $query): array
    {
        $cards = [];
        $sortOptions = ['date', 'title'];
        $archived = ($query['view'] ?? null) === 'archived';
        foreach (EventWorkspace::listedEvents($workspace, $archived) as $event) {
            if ($event['workspaceAccess']) {
                $event['taskCount'] = $event['tasksDone'] = 0;
                $event['requirementCount'] = $event['requirementsDone'] = 0;
            } else {
                $event['status'] = ! empty($event['inProgress']) ? 'In progress'
                    : ($event['registrationOpen'] ? 'Registration open' : 'Registration closed');
            }
            $cards[$event['id']] = $event;
        }
        if (array_filter($cards, static fn (array $event): bool => $event['workspaceAccess'])) {
            $sortOptions = [...$sortOptions, 'progress', 'budget'];
        }
        foreach ($workspace['tasks'] as $task) {
            if (! isset($cards[$task['eventId']])) {
                continue;
            }
            $cards[$task['eventId']]['taskCount']++;
            $cards[$task['eventId']]['tasksDone'] += (int) ($task['status'] === 'Completed');
        }
        foreach ($workspace['requirements'] as $requirement) {
            if (! isset($cards[$requirement['eventId']])) {
                continue;
            }
            $cards[$requirement['eventId']]['requirementCount']++;
            $cards[$requirement['eventId']]['requirementsDone'] += (int) $requirement['done'];
        }
        $categories = array_unique(array_merge(
            ['Academic', 'Workshop', 'Community', 'Social', 'Competition', 'Other'], array_column($cards, 'category')
        ));
        $filters = [
            'q'        => is_string($query['q'] ?? null) ? trim($query['q']) : '',
            'category' => in_array($query['category'] ?? null, $categories, true) ? $query['category'] : '',
            'sort'     => in_array($query['sort'] ?? null, $sortOptions, true) ? $query['sort'] : 'date',
        ];

        $events = [];
        foreach ($cards as $card) {
            if ($filters['category'] !== '' && $card['category'] !== $filters['category']) {
                continue;
            }
            $fields = [$card['title'], $card['description'], $card['venue'], $card['category'], $card['status']];
            if ($filters['q'] !== '' && mb_stripos(implode("\n", $fields), $filters['q']) === false) {
                continue;
            }
            if ($card['workspaceAccess']) {
                $total = $card['taskCount'] + $card['requirementCount'];
                $done = $card['tasksDone'] + $card['requirementsDone'];
                $card['progress'] = $total ? (int) round(100 * $done / $total) : 0;
            }
            $events[] = $card;
        }
        usort($events, static function (array $a, array $b) use ($filters): int {
            return match ($filters['sort']) {
                'title'    => strcasecmp($a['title'], $b['title']),
                'progress' => ($b['progress'] ?? 0) <=> ($a['progress'] ?? 0),
                'budget'   => ($b['budgetCents'] ?? 0) <=> ($a['budgetCents'] ?? 0),
                default    => 0,
            };
        });

        return compact('events', 'categories', 'filters', 'archived', 'sortOptions');
    }
}
