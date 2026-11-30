<?php

namespace App\Controllers;

use App\Libraries\EventReportDocument;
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
        $filename = ($slug ?: 'event-' . $eventId) . '-' . $event['date'] . '-report.docx';

        return $this->response->download($filename, (new EventReportDocument())->generate($report))
            ->setContentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document', '')
            ->noCache();
    }
}
