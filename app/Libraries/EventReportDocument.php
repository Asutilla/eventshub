<?php

namespace App\Libraries;

use DateTimeImmutable;
use RuntimeException;
use ZipStream\ZipStream;

class EventReportDocument
{
    public function generate(array $report): string
    {
        $document = view('reports/event_word', $this->templateData($report), ['saveData' => false, 'debug' => false]);
        $stream = fopen('php://memory', 'w+b');
        if ($stream === false) {
            throw new RuntimeException('Could not create the Word report stream.');
        }

        try {
            // A Word document uses a conventional ZIP package with sizes in its file headers.
            $archive = new ZipStream(
                outputStream: $stream,
                enableZip64: false,
                defaultEnableZeroHeader: false,
                sendHttpHeaders: false,
            );
            $archive->addFile('[Content_Types].xml', <<<'XML'
                <?xml version="1.0" encoding="UTF-8"?>
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                  <Default Extension="png" ContentType="image/png"/>
                  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
                  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
                </Types>
                XML);
            $archive->addFile('_rels/.rels', <<<'XML'
                <?xml version="1.0" encoding="UTF-8"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
                </Relationships>
                XML);
            $archive->addFile('word/_rels/document.xml.rels', <<<'XML'
                <?xml version="1.0" encoding="UTF-8"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
                  <Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/eventshub-mark.png"/>
                </Relationships>
                XML);
            $archive->addFile('word/document.xml', $document);
            $archive->addFileFromPath('word/styles.xml', APPPATH . 'Views/reports/word_styles.xml');
            $archive->addFileFromPath('word/media/eventshub-mark.png', FCPATH . 'images/eventshub-mark.png');
            $archive->finish();

            rewind($stream);
            $bytes = stream_get_contents($stream);
            if ($bytes === false) {
                throw new RuntimeException('Could not read the generated Word report.');
            }

            return $bytes;
        } finally {
            fclose($stream);
        }
    }

    private function templateData(array $report): array
    {
        $event = $report['event'];
        $tasks = (int) $report['tasks']['total'];
        $completedTasks = (int) $report['tasks']['completed'];
        $requirements = (int) $report['requirements']['total'];
        $completedRequirements = (int) $report['requirements']['completed'];
        $budget = (int) $event['budget_cents'];
        $allocated = (int) $report['tasks']['allocated_cents'];
        $team = array_column($report['team'], 'name');

        return [
            'title' => $event['title'],
            'date' => (new DateTimeImmutable($event['date']))->format('F j, Y'),
            'organizer' => $event['organizer'],
            'team' => $team ? implode('; ', $team) : 'No assigned team members',
            'attendance' => [
                'Expected' => (string) ($event['attendees'] ?? 'Not specified'),
                'Registered' => (string) $report['attendance']['registered'],
                'Attended on event day' => (string) $report['attendance']['attended'],
            ],
            'progress' => [
                ['Total tasks', (string) $tasks, 'To-do tasks', (string) ($tasks - $completedTasks)],
                ['Completed tasks', (string) $completedTasks, 'Task completion', $this->percentage($completedTasks, $tasks)],
                ['Requirements completed', "{$completedRequirements} of {$requirements}", 'Overall preparation',
                    $this->percentage($completedTasks + $completedRequirements, $tasks + $requirements)],
            ],
            'budget' => [
                'Total budget' => $this->pesos($budget),
                'Allocated to tasks' => $this->pesos($allocated),
                'Remaining budget' => $this->pesos($budget - $allocated),
            ],
            'overBudget' => $allocated > $budget,
        ];
    }

    private function percentage(int $completed, int $total): string
    {
        return ($total > 0 ? round($completed / $total * 100) : 0) . '%';
    }

    private function pesos(int $cents): string
    {
        return sprintf('%s₱%s.%02d', $cents < 0 ? '-' : '', number_format(abs(intdiv($cents, 100))), abs($cents % 100));
    }
}
