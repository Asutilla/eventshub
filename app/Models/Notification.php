<?php

namespace App\Models;

use CodeIgniter\Database\BaseConnection;

class Notification
{
    private const PAGE_SIZE = 20;

    public function __construct(private BaseConnection $db)
    {
    }

    public function send(array $recipients, string $title, string $message, string $path): void
    {
        if ($recipients === []) {
            return;
        }
        $details = ['title' => $title, 'message' => $message, 'path' => $path, 'created_at' => gmdate('Y-m-d H:i:s')];
        $this->db->table('notifications')->insertBatch(array_map(
            static fn ($id): array => ['user_id' => $id] + $details,
            $recipients
        ));
    }

    public function unreadCount(int $userId): int
    {
        return $this->inbox($userId)->where('read_at', null)->countAllResults();
    }

    public function page(int $userId, ?string $before): array
    {
        $query = $this->inbox($userId);
        if ($before !== null) {
            $query->where('id <', $before);
        }
        $rows = $query->orderBy('id', 'DESC')->limit(self::PAGE_SIZE + 1)->get()->getResultArray();
        $hasMore = count($rows) > self::PAGE_SIZE;
        $items = array_map(static function (array $row): array {
            [$route, $anchor] = array_pad(explode('#', $row['path'], 2), 2, '');
            return [
                'id' => (string) $row['id'],
                'title' => $row['title'],
                'message' => $row['message'],
                'url' => parse_url(site_url($route), PHP_URL_PATH) . ($anchor === '' ? '' : '#' . $anchor),
                'createdAt' => str_replace(' ', 'T', $row['created_at']) . 'Z',
                'read' => $row['read_at'] !== null,
            ];
        }, array_slice($rows, 0, self::PAGE_SIZE));

        return ['items' => $items, 'next' => $hasMore ? end($items)['id'] : null];
    }

    public function markRead(int $userId, ?string $id): void
    {
        $query = $this->inbox($userId)->where('read_at', null);
        if ($id !== null) {
            $query->where('id', $id);
        }
        $query->update(['read_at' => gmdate('Y-m-d H:i:s')]);
    }

    private function inbox(int $userId): \CodeIgniter\Database\BaseBuilder
    {
        return $this->db->table('notifications')->where('user_id', $userId);
    }
}
