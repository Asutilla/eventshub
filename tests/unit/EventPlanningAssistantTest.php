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
    public function testPlanCheckOnlySuggestsChangesForSavedRequirementsAndTasks(): void
    {
        $suggestion = ['title' => 'Test the projector', 'description' => 'Connect the presenter’s laptop.',
            'reason' => 'The setup task does not specify a connection test.'];
        $response = $this->createStub(ResponseInterface::class);
        $response->method('getStatusCode')->willReturn(200);
        $response->method('getBody')->willReturn(json_encode([
            'status' => 'completed',
            'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
                'type' => 'output_text',
                'text' => json_encode(['suggestions' => [
                    ['requirementId' => '99', 'existingTaskId' => ''] + $suggestion,
                    ['requirementId' => '10', 'existingTaskId' => '99'] + $suggestion,
                    ['requirementId' => '10', 'existingTaskId' => '20'] + $suggestion,
                    ['requirementId' => '10', 'existingTaskId' => ''] + $suggestion,
                ]]),
            ]]]],
        ]));
        $http = $this->createMock(CURLRequest::class);
        $http->expects($this->once())->method('post')->willReturn($response);
        Services::injectMock('curlrequest', $http);

        $this->assertSame([[
            'requirementId' => '10', 'requirementName' => 'Projector',
            'existingTaskId' => '20', 'existingTaskTitle' => 'Set up AV',
        ] + $suggestion], (new EventPlanningAssistant())->checkPlan([
            'event' => ['title' => 'Campus workshop'],
            'requirements' => [['id' => '10', 'name' => 'Projector']],
            'tasks' => [['id' => '20', 'title' => 'Set up AV']],
        ]));
    }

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
                        'kind' => 'records',
                        'answer' => 'Start with the overdue venue task.',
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
            $this->assertSame('Help me prioritize.', $input['recentTurns'][0]['question']);
            $this->assertArrayHasKey('Task assignments', $input['guide']);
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
        ], [['question' => 'Help me prioritize.', 'reply' => 'Start by looking at deadlines.']]);

        $this->assertSame('Start with the overdue venue task.', $answer['answer']);
        $this->assertSame([
            ['text' => 'Task: Confirm venue — not marked complete; due 2000-01-01 (overdue); assigned.', 'section' => 'tasks'],
            ['text' => 'Task: Sound check — not marked complete; no deadline recorded; unassigned.', 'section' => 'tasks'],
            ['text' => 'No requirements recorded for this event.', 'section' => 'details'],
        ], $answer['facts']);
        $this->assertSame(['Confirm the venue first, then schedule a sound check.'], $answer['suggestions']);
        $this->assertFalse($answer['recordsOmitted']);
    }

    public function testUnsupportedAndConfirmationQuestionsDoNotDisplayModelClaims(): void
    {
        $http = $this->createMock(CURLRequest::class);
        $kinds = ['unrelated', 'records', 'confirmation', 'browse'];
        $http->expects($this->exactly(4))->method('post')->willReturnCallback(function () use (&$kinds) {
            $response = $this->createStub(ResponseInterface::class);
            $response->method('getStatusCode')->willReturn(200);
            $response->method('getBody')->willReturn(json_encode([
                'status' => 'completed',
                'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
                    'type' => 'output_text', 'text' => json_encode([
                        'kind' => array_shift($kinds), 'answer' => 'Unsupported claim', 'factIds' => ['unknown', 'tasks-9'],
                        'suggestions' => ['Unsupported advice'],
                    ]),
                ]]]],
            ]));
            return $response;
        });
        Services::injectMock('curlrequest', $http);
        $assistant = new EventPlanningAssistant();
        $offTopic = $assistant->answer('Solve my algebra homework.');
        $this->assertStringContainsString('campus event planning', $offTopic['answer']);
        $this->assertSame([], $offTopic['suggestions']);
        $missing = $assistant->answer('Is our projector booked?');
        $this->assertStringContainsString('workspace', $missing['answer']);
        $this->assertSame([], $missing['facts']);
        $this->assertSame([], $missing['suggestions']);
        $confirmation = $assistant->answer('Have we booked the projector?', [
            'event' => ['title' => 'Workshop', 'category' => 'Workshop', 'date' => '2099-12-31', 'start_time' => '09:00'],
            'tasks' => [['id' => 9, 'title' => 'Prepare projector', 'status' => 'Todo', 'assigned' => false, 'due_date' => null]],
            'requirements' => [],
        ]);
        $this->assertStringContainsString('can’t confirm', $confirmation['answer']);
        $this->assertStringContainsString('Prepare projector', $confirmation['facts'][0]['text']);
        $this->assertSame([], $confirmation['suggestions']);
        $upcoming = $assistant->answer('Are there upcoming campus events?');
        $this->assertSame('browse', $upcoming['action']);
        $this->assertStringContainsString('published events', $upcoming['answer']);
        $this->assertSame([], $upcoming['suggestions']);
    }

    public function testDraftKeepsSuggestionsButDropsDetailsWithoutEvidenceInTheIdea(): void
    {
        $response = $this->createStub(ResponseInterface::class);
        $response->method('getStatusCode')->willReturn(200);
        $response->method('getBody')->willReturn(json_encode([
            'status' => 'completed',
            'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
                'type' => 'output_text', 'text' => json_encode([
                    'title' => 'Photography workshop', 'category' => 'Workshop',
                    'evidence' => ['date' => '', 'venue' => 'Room A', 'attendees' => '30', 'budgetText' => '₱8,000'],
                    'tasks' => [
                        ['title' => 'Test the projector', 'requirement' => 'Projector', 'catalogId' => 'projection', 'daysBefore' => 2, 'estimateCents' => 150000],
                        ['title' => 'Set up the projector', 'requirement' => 'Projector', 'catalogId' => 'projection', 'estimateCents' => 150000],
                    ],
                ]),
            ]]]],
        ]));
        $http = $this->createMock(CURLRequest::class);
        $http->expects($this->once())->method('post')->willReturn($response);
        Services::injectMock('curlrequest', $http);

        $draft = (new EventPlanningAssistant())->draftPlan('A photography workshop for 30 students, with a ₱8,000 budget.')['draft'];
        $this->assertSame('Photography workshop', $draft['event']['title']);
        $this->assertSame('30', $draft['event']['attendees']);
        $this->assertSame('', $draft['event']['date']);
        $this->assertSame('', $draft['event']['venue']);
        $this->assertSame('8000.00', $draft['event']['budgetText']);
        $this->assertCount(1, $draft['tasks']);
        $this->assertSame('Projector', $draft['tasks'][0]['requirement']);
        $this->assertSame('', $draft['tasks'][0]['deadline']);
        $this->assertSame(150000, $draft['tasks'][0]['estimateCents']);
    }

    public function testRevisionCanReplaceTheBudgetAndClearTheEventDateWithoutChangingOtherFacts(): void
    {
        $response = $this->createStub(ResponseInterface::class);
        $response->method('getStatusCode')->willReturn(200);
        $response->method('getBody')->willReturn(json_encode([
            'status' => 'completed',
            'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
                'type' => 'output_text', 'text' => json_encode([
                    'title' => 'Photography workshop', 'category' => 'Workshop',
                    'evidence' => ['startTime' => '9 am', 'attendees' => '30'],
                    'clearEvidence' => ['date' => 'clear the date'],
                    'tasks' => [['title' => 'Check camera rentals', 'daysBefore' => 2]],
                ]),
            ]]]],
        ]));
        $http = $this->createMock(CURLRequest::class);
        $http->expects($this->once())->method('post')->willReturn($response);
        Services::injectMock('curlrequest', $http);

        $draft = (new EventPlanningAssistant())->draftPlan('Photography workshop at Studio A', [], [
            'event' => ['venue' => 'Studio A', 'date' => '2099-12-01', 'budgetText' => '8000.00', 'attendees' => '50'],
            'tasks' => [],
        ], 'Set the budget to PHP 5,000, start at 9 am, and clear the date. Bring 300 flyers.')['draft'];
        $this->assertSame('5000.00', $draft['event']['budgetText']);
        $this->assertSame('Studio A', $draft['event']['venue']);
        $this->assertSame('50', $draft['event']['attendees']);
        $this->assertSame('09:00', $draft['event']['startTime']);
        $this->assertSame('', $draft['event']['date']);
        $this->assertSame('', $draft['tasks'][0]['deadline']);
    }

    public function testClarificationKeepsTheTypedValuesAndDatesTasksFromTheProvidedDate(): void
    {
        $response = $this->createStub(ResponseInterface::class);
        $response->method('getStatusCode')->willReturn(200);
        $response->method('getBody')->willReturn(json_encode([
            'status' => 'completed',
            'output' => [['type' => 'message', 'role' => 'assistant', 'content' => [[
                'type' => 'output_text', 'text' => json_encode([
                    'title' => 'Photography workshop', 'category' => 'Workshop',
                    'evidence' => ['venue' => 'Studio B', 'startTime' => '11 am'],
                    'tasks' => [['title' => 'Test the equipment', 'daysBefore' => 2]],
                ]),
            ]]]],
        ]));
        $http = $this->createMock(CURLRequest::class);
        $http->expects($this->once())->method('post')->willReturn($response);
        Services::injectMock('curlrequest', $http);

        $draft = (new EventPlanningAssistant())->draftPlan(
            'Photography workshop. Studio B at 11 am was mentioned as an alternative.',
            ['venue' => 'Studio A', 'date' => '2099-12-03', 'startTime' => '09:00'],
            ['event' => ['budgetText' => '8000.00'], 'tasks' => []],
        )['draft'];
        $this->assertSame('Studio A', $draft['event']['venue']);
        $this->assertSame('09:00', $draft['event']['startTime']);
        $this->assertSame('8000.00', $draft['event']['budgetText']);
        $this->assertSame('2099-12-01', $draft['tasks'][0]['deadline']);
    }
}
