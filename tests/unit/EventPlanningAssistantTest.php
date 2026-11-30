<?php

use App\Libraries\EventPlanningAssistant;
use CodeIgniter\HTTP\CURLRequest;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\Test\CIUnitTestCase;
use Config\Services;

/**
 * @internal
 */
final class EventPlanningAssistantTest extends CIUnitTestCase
{
    public function testOnlyRecordedFactsAreReturnedAndPrivateFieldsStayOutOfTheRequest(): void
    {
        $response = $this->createStub(ResponseInterface::class);
        $response->method('getStatusCode')->willReturn(200);
        $response->method('getBody')->willReturn(json_encode([
            'status' => 'completed',
            'output' => [[
                'type' => 'message',
                'role' => 'assistant',
                'content' => [[
                    'type' => 'output_text',
                    'text' => json_encode([
                        'factIds' => ['tasks-12', 'invented-task', 'tasks-13', 'tasks-12', 'requirements-summary'],
                        'suggestions' => ['Confirm the venue first, then schedule a sound check.'],
                    ]),
                ]],
            ]],
        ]));

        $http = $this->createMock(CURLRequest::class);
        $http->expects($this->once())->method('post')->willReturnCallback(function (string $url, array $options) use ($response) {
            $this->assertSame('https://api.openai.com/v1/responses', $url);
            $this->assertFalse($options['json']['store']);
            $input = json_decode($options['json']['input'], true, flags: JSON_THROW_ON_ERROR);
            $this->assertSame('What should we tackle next?', $input['question']);
            $this->assertStringNotContainsString('fixture-private', $options['json']['input']);
            $this->assertStringContainsString('(overdue)', $input['records']['tasks-12']);

            return $response;
        });
        Services::injectMock('curlrequest', $http);

        $answer = (new EventPlanningAssistant())->answer('What should we tackle next?', [
            'event' => ['title' => 'Campus fair', 'category' => 'Fair', 'date' => '2099-12-31',
                'start_time' => '09:00:00', 'description' => 'fixture-private-description'],
            'tasks' => [
                ['id' => '12', 'title' => 'Confirm venue', 'due_date' => '2000-01-01',
                    'status' => 'Todo', 'assigned' => true, 'instructions' => 'fixture-private-instructions'],
                ['id' => '13', 'title' => 'Sound check', 'due_date' => null,
                    'status' => 'Todo', 'assigned' => false, 'assignee' => 'fixture-private-name'],
            ],
            'requirements' => [],
        ]);

        $this->assertSame([
            ['text' => 'Task: Confirm venue — not marked complete; due 2000-01-01 (overdue); assigned.', 'section' => 'tasks'],
            ['text' => 'Task: Sound check — not marked complete; no deadline recorded; unassigned.', 'section' => 'tasks'],
            ['text' => 'No requirements recorded for this event.', 'section' => 'details'],
        ], $answer['facts']);
        $this->assertSame(['Confirm the venue first, then schedule a sound check.'], $answer['suggestions']);
        $this->assertFalse($answer['recordsOmitted']);
    }
}
