<?php

namespace App\Controllers;

use App\Models\Notification;
use CodeIgniter\HTTP\ResponseInterface;

class Notifications extends BaseController
{
    public function index(): ResponseInterface
    {
        $response = $this->response->noCache();
        $userId = (int) session()->get('accountId');
        if (! $userId) {
            return $response->setStatusCode(401)->setJSON(['error' => 'Sign in to view notifications.']);
        }
        $before = $this->request->getGet('before');
        if ($before !== null && ! $this->validId($before)) {
            return $response->setStatusCode(400)->setJSON(['error' => 'Invalid notification page.']);
        }
        $data = ['userId' => 'db-user-' . $userId, 'csrf' => csrf_hash()];
        session()->close();

        $notifications = new Notification(db_connect());
        $data['unread'] = $notifications->unreadCount($userId);
        if ($this->request->getGet('list') === '1') {
            $data += $notifications->page($userId, $before);
        }
        return $response->setJSON($data);
    }

    public function read(): ResponseInterface
    {
        $response = $this->response->noCache();
        $userId = (int) session()->get('accountId');
        if (! $userId || $this->request->getPost('userId') !== 'db-user-' . $userId) {
            return $response->setStatusCode(401)->setJSON(['error' => 'Sign in again to update notifications.']);
        }
        $id = $this->request->getPost('id');
        if ($id !== 'all' && ! $this->validId($id)) {
            return $response->setStatusCode(400)->setJSON(['error' => 'Invalid notification selection.']);
        }
        $notifications = new Notification(db_connect());
        $notifications->markRead($userId, $id === 'all' ? null : $id);
        return $response->setJSON(['unread' => $notifications->unreadCount($userId)]);
    }

    private function validId(mixed $id): bool
    {
        return is_string($id) && preg_match('/^[1-9][0-9]{0,19}$/D', $id) === 1;
    }
}
