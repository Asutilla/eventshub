<?php

namespace App\Models;

use RuntimeException;
use Throwable;

class LoginLimit
{
    private const WINDOW = 300;

    /** Check credentials and count failures under the same locks across concurrent requests. */
    public function authenticate(string $email, string $password, string $ip): array
    {
        $db = db_connect();
        $now = time();
        if (random_int(1, 100) === 1) {
            $db->query('DELETE FROM login_limits WHERE expires_at <= ? ORDER BY expires_at LIMIT 500', [$now]);
        }

        $ipKey = hash('sha256', 'ip:' . $ip);
        $user = (new UserModel())->where('email', $email)->first();
        // Use the stored spelling for all addresses the database treats as equivalent.
        $accountKey = hash('sha256', 'email:' . ($user['email'] ?? $email));
        $retry = 0;
        $db->transException(true)->transBegin();
        try {
            foreach ([$ipKey => 60, $accountKey => 6] as $key => $limit) {
                $db->query('INSERT INTO login_limits (bucket, expires_at) VALUES (?, ?)
                    ON DUPLICATE KEY UPDATE bucket = bucket', [$key, $now + self::WINDOW]);
                $row = $db->query('SELECT failures, expires_at FROM login_limits WHERE bucket = ? FOR UPDATE', [$key])->getRowArray();
                if ($row['expires_at'] <= $now) {
                    $db->table('login_limits')->where('bucket', $key)
                        ->update(['expires_at' => $now + self::WINDOW, 'failures' => 0]);
                } elseif ($row['failures'] >= $limit) {
                    $retry = (int) $row['expires_at'] - $now;
                    break;
                }
            }
            if ($retry === 0) {
                if ($user === null || ! password_verify($password, $user['password_hash'])) {
                    $user = null;
                    $db->table('login_limits')->whereIn('bucket', [$ipKey, $accountKey])->increment('failures');
                } else {
                    $db->table('login_limits')->where('bucket', $accountKey)->delete();
                }
            }
            if (! $db->transStatus() || ! $db->transCommit()) {
                throw new RuntimeException('Could not complete login check.');
            }
        } catch (Throwable $error) {
            $db->transRollback();
            throw $error;
        }
        return ['user' => $retry === 0 ? $user : null, 'retryAfter' => $retry];
    }
}
