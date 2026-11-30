<?php

namespace App\Commands;

use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

class EventReviewer extends BaseCommand
{
    protected $group = 'EventsHub';
    protected $name = 'events:reviewer';
    protected $description = 'Grant or revoke campus event review access for an existing account.';
    protected $usage = 'events:reviewer <grant|revoke> <email>';

    public function run(array $params): int
    {
        $action = $params[0] ?? '';
        $email = strtolower(trim($params[1] ?? ''));
        if (count($params) !== 2 || ! in_array($action, ['grant', 'revoke'], true) || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            CLI::error('Usage: php spark events:reviewer <grant|revoke> <email>');
            return EXIT_ERROR;
        }
        $users = db_connect()->table('users');
        $user = $users->select('id, email_verified_at')->where('email', $email)->get()->getRowArray();
        if ($user === null || ($action === 'grant' && $user['email_verified_at'] === null)) {
            CLI::error('An existing account with a verified email is required to grant review access.');
            return EXIT_ERROR;
        }
        if (! $users->where('id', $user['id'])->update(['is_admin' => $action === 'grant'])) {
            CLI::error('Could not update event review access.');
            return EXIT_ERROR;
        }
        CLI::write($action === 'grant' ? 'Event review access granted.' : 'Event review access revoked.', 'green');
        return EXIT_SUCCESS;
    }
}
