<?php

namespace App\Controllers;

use App\Models\EventReport;
use CodeIgniter\HTTP\ResponseInterface;

class EventReports extends BaseController
{
    public function download(string $eventId): ResponseInterface
    {
        $userId = (int) session()->get('accountId');
        if (! $userId) {
            return $this->response->noCache()->setStatusCode(401)->setContentType('text/plain')
                ->setBody('Sign in to export an event report.');
        }

        $report = (new EventReport())->forOrganizer($eventId, $userId);
        if ($report === null) {
            return $this->response->noCache()->setStatusCode(403)->setContentType('text/plain')
                ->setBody('Only the event organizer can export this report.');
        }

        $event = $report['event'];
        $slug = trim(substr(preg_replace('/[^a-z0-9]+/', '-', strtolower($event['title'])), 0, 80), '-');
        $filename = ($slug ?: 'event-' . $eventId) . '-' . $event['date'] . '-report.csv';

        return $this->response->download($filename, $this->csv($report))
            ->setContentType('text/csv')->noCache();
    }

    private function csv(array $report): string
    {
        $event = $report['event'];
        $totalTasks = (int) $report['tasks']['total'];
        $completedTasks = (int) $report['tasks']['completed'];
        $totalRequirements = (int) $report['requirements']['total'];
        $completedRequirements = (int) $report['requirements']['completed'];
        $totalItems = $totalTasks + $totalRequirements;
        $budget = (int) $event['budget_cents'];
        $allocated = (int) $report['tasks']['allocated_cents'];

        $row = [
            'Event title' => $this->spreadsheetText($event['title']),
            'Event date' => $event['date'],
            'Organizer' => $this->spreadsheetText($event['organizer']),
            'Team members' => $this->spreadsheetText(implode('; ', array_column($report['team'], 'name'))),
            'Expected attendees' => $event['attendees'],
            'Total registrations' => $report['attendance']['registered'],
            'Attended on event day' => $report['attendance']['attended'],
            'Total tasks' => $totalTasks,
            'To-do tasks' => $totalTasks - $completedTasks,
            'Completed tasks' => $completedTasks,
            'Task completion (%)' => $totalTasks ? round($completedTasks / $totalTasks * 100) : 0,
            'Total requirements' => $totalRequirements,
            'Completed requirements' => $completedRequirements,
            'Overall preparation (%)' => $totalItems ? round(($completedTasks + $completedRequirements) / $totalItems * 100) : 0,
            'Total budget (PHP)' => $this->pesos($budget),
            'Allocated to tasks (PHP)' => $this->pesos($allocated),
            'Remaining budget (PHP)' => $this->pesos($budget - $allocated),
        ];

        $file = fopen('php://memory', 'w+b');
        fwrite($file, "\xEF\xBB\xBF"); // Let Excel detect UTF-8 names.
        fputcsv($file, array_keys($row), escape: '', eol: "\r\n");
        fputcsv($file, array_values($row), escape: '', eol: "\r\n");
        rewind($file);
        $csv = stream_get_contents($file);
        fclose($file);

        return $csv;
    }

    private function spreadsheetText(string $text): string
    {
        // CSV quoting alone does not prevent spreadsheet formula interpretation.
        return preg_match('/^(?:[\t\r\n]|[\p{Z}\p{Cc}\p{Cf}]*[=+\-@＝＋－＠])/u', $text) ? "'" . $text : $text;
    }

    private function pesos(int $cents): string
    {
        return sprintf('%s%d.%02d', $cents < 0 ? '-' : '', abs(intdiv($cents, 100)), abs($cents % 100));
    }
}
