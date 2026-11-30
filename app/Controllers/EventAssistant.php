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
        $data = strlen($body) <= 65536 ? json_decode($body, true) : null;
        $question = is_string($data['question'] ?? null) ? trim($data['question']) : '';
        $draftPlan = $eventId === null && ($data['draftPlan'] ?? null) === true;
        $limit = EventPlanningAssistant::MAX_QUESTION_LENGTH;
        if ($question === '' || mb_strlen($question) > $limit) {
            return $this->reply(['error' => "Enter a question of up to {$limit} characters."], 422);
        }
        $history = $data['history'] ?? [];
        if (! is_array($history) || ! array_is_list($history) || count($history) > EventPlanningAssistant::HISTORY_TURNS) {
            return $this->reply(['error' => 'Invalid chat history. Reload to start a new chat.'], 422);
        }
        foreach ($history as $turn) {
            if (! is_array($turn) || count($turn) !== 2 || ! is_string($turn['question'] ?? null)
                || ! is_string($turn['reply'] ?? null) || mb_strlen($turn['question']) > $limit
                || mb_strlen($turn['reply']) > EventPlanningAssistant::HISTORY_REPLY_LENGTH) {
                return $this->reply(['error' => 'Invalid chat history. Reload to start a new chat.'], 422);
            }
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

            $limit = (new EventAssistantLimit())->reserve($userId);
            if ($limit !== null) {
                $message = $limit['limit'] === 'day'
                    ? 'You’ve reached today’s 30-question limit. Try again after midnight UTC.'
                    : "You can ask 3 AI questions per minute. Try again in {$limit['retryAfter']} seconds.";
                return $this->reply(['error' => $message . ' Quick answers are still available.'] + $limit, 429)
                    ->setHeader('Retry-After', (string) $limit['retryAfter']);
            }

            // Persist the regenerated CSRF token and release the session before waiting for the provider.
            $session->close();
            $assistant = new EventPlanningAssistant();
            return $this->reply($draftPlan ? $assistant->draftPlan($question) : $assistant->answer($question, $planning, $history));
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
