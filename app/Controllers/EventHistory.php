<?php

namespace App\Controllers;

use App\Models\RemovedEventHistory;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use DomainException;
use Throwable;

class EventHistory extends BaseController
{
    public function purge(string $eventId): ResponseInterface
    {
        $reviewer = (new UserModel())->sessionProfile();
        if (empty($reviewer['isAdmin'])) {
            return $this->response->noCache()->setStatusCode(404)->setBody('Page not found.');
        }

        $title = $this->request->getPost('title');
        if (! is_string($title) || $title === '' || mb_strlen($title) > 255) {
            session()->setFlashdata('historyError', 'Refresh the list before deleting event history.');
            return $this->returnToHistory();
        }

        try {
            (new RemovedEventHistory(db_connect()))->purge($eventId, $title, (int) session()->get('accountId'));
            session()->setFlashdata('historyNotice', 'Event history permanently deleted.');
        } catch (DomainException $error) {
            session()->setFlashdata('historyError', $error->getMessage());
        } catch (Throwable) {
            log_message('error', 'Could not permanently delete an event history record.');
            session()->setFlashdata('historyError', 'Could not delete the event history. Please try again.');
        }
        return $this->returnToHistory();
    }

    private function returnToHistory(): ResponseInterface
    {
        return $this->response->noCache()->redirect(parse_url(site_url('admin/history'), PHP_URL_PATH), 'location', 303);
    }
}
