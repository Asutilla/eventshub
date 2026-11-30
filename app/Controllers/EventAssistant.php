<?php

namespace App\Controllers;

use App\Libraries\EventPlanningAssistant;
use App\Models\EventAssistantLimit;
use App\Models\EventWorkspace;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class EventAssistant extends BaseController
{
    public function ask(?string $eventId = null): ResponseInterface
    {
        $session = session();
        $userId = (int) $session->get('accountId');
        if (! $userId) {
            return $this->reply(['error' => 'Sign in to ask the assistant.'], 401);
        }

        $body = $this->request->getBody() ?? '';
        $data = strlen($body) <= 8192 ? json_decode($body, true) : null;
        $question = is_string($data['question'] ?? null) ? trim($data['question']) : '';
        $limit = EventPlanningAssistant::MAX_QUESTION_LENGTH;
        if ($question === '' || mb_strlen($question) > $limit) {
            return $this->reply(['error' => "Enter a question of up to {$limit} characters."], 422);
        }

        try {
            $planning = null;
            if ($eventId !== null) {
                $planning = (new EventWorkspace())->planningRecords($eventId, $userId);
                if ($planning === null) {
                    return $this->reply(['error' => 'This event is not available to your account.'], 404);
                }
            }
            if (! EventPlanningAssistant::isConfigured()) {
                return $this->reply(['error' => 'AI questions are not set up yet. You can still use Quick answers.'], 503);
            }

            $retry = (new EventAssistantLimit())->reserve($userId);
            if ($retry > 0) {
                return $this->reply(['error' => 'You’ve reached today’s AI question limit. Try again after midnight UTC or use Quick answers.'], 429)
                    ->setHeader('Retry-After', (string) $retry);
            }

            // Persist the regenerated CSRF token and release the session before waiting for the provider.
            $session->close();
            $assistant = new EventPlanningAssistant();
            return $this->reply($planning === null
                ? $assistant->answerAboutSite($question)
                : $assistant->answer($question, $planning));
        } catch (Throwable) {
            // Provider errors can include the question, event facts, or API key.
            log_message('error', 'EventsHub could not answer an event assistant question.');
            return $this->reply(['error' => 'The AI assistant is unavailable right now. Try again or use Quick answers.'], 503);
        }
    }

    private function reply(array $data, int $status = 200): ResponseInterface
    {
        return $this->response->noCache()->setStatusCode($status)->setJSON($data + ['csrf' => csrf_hash()]);
    }
}
