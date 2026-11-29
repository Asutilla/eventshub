<?php

namespace App\Controllers;

use App\Models\UserModel;
use CodeIgniter\Database\Exceptions\DatabaseException;
use CodeIgniter\HTTP\ResponseInterface;

class Account extends BaseController
{
    public function signup(): ResponseInterface
    {
        return $this->saveProfile(true);
    }

    public function profile(): ResponseInterface
    {
        return $this->saveProfile(false);
    }

    private function saveProfile(bool $register): ResponseInterface
    {
        $id = session()->get('accountId');
        if (! $register && $id === null) {
            return $this->error('Sign in before updating your profile.', 401);
        }
        $name = trim($this->field('name'));
        $email = strtolower(trim($this->field('email')));
        if ($name === '' || mb_strlen($name) > 80) {
            return $this->error('Enter a name of up to 80 characters.');
        }
        if (strlen($email) > 254 || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->error('Enter a valid email address.');
        }
        $data = ['name' => $name, 'email' => $email];
        $users = new UserModel();
        try {
            if ($register) {
                $password = $this->field('password');
                if (! $this->validPassword($password)) {
                    return $this->error('Use a password between 8 and 128 characters.');
                }
                $now = gmdate('Y-m-d H:i:s');
                $id = $users->insert($data + [
                    'password_hash' => password_hash($password, PASSWORD_ARGON2ID),
                    'created_at'    => $now,
                    'last_login_at' => $now, // Sign-up also signs the user in.
                ]);
                if ($id === false) {
                    return $this->error('The account could not be created.', 500);
                }
                $this->startSession($id);
            } elseif (! $users->update($id, $data)) {
                return $this->error('The profile could not be saved.', 500);
            }
        } catch (DatabaseException $e) {
            if ((int) $e->getCode() === 1062) {
                return $this->error('An account with this email already exists.', 409);
            }
            throw $e;
        }
        return $this->success($users);
    }

    public function login(): ResponseInterface
    {
        $users = new UserModel();
        $user = $users->where('email', strtolower(trim($this->field('email'))))->first();
        if ($user === null || ! password_verify($this->field('password'), $user['password_hash'])) {
            return $this->error('Email or password is incorrect.', 401);
        }
        if (! $users->update($user['id'], ['last_login_at' => gmdate('Y-m-d H:i:s')])) {
            return $this->error('Sign-in could not be completed.', 500);
        }
        $this->startSession($user['id']);
        return $this->success($users);
    }

    public function password(): ResponseInterface
    {
        $id = session()->get('accountId');
        $users = new UserModel();
        $user = $id === null ? null : $users->find($id);
        if ($user === null) {
            return $this->error('Sign in before changing your password.', 401);
        }
        if (! password_verify($this->field('currentPassword'), $user['password_hash'])) {
            return $this->error('Your current password is incorrect.');
        }
        $newPassword = $this->field('newPassword');
        if (! $this->validPassword($newPassword)) {
            return $this->error('Use a new password between 8 and 128 characters.');
        }
        $db = db_connect();
        $saved = $db->table('users')->where('id', $id)->where('password_hash', $user['password_hash'])
            ->update(['password_hash' => password_hash($newPassword, PASSWORD_ARGON2ID)]);
        if (! $saved || $db->affectedRows() !== 1) {
            return $this->error('The password changed. Please sign in again.', 409);
        }
        session()->regenerate(true);
        return $this->success($users);
    }

    public function logout(): ResponseInterface
    {
        session()->destroy();
        return $this->response->noCache()->setJSON(['ok' => true, 'user' => null]);
    }

    private function field(string $name): string
    {
        $value = $this->request->getPost($name);
        return is_string($value) ? $value : '';
    }

    private function validPassword(string $password): bool
    {
        $length = mb_strlen($password);
        return $length >= 8 && $length <= 128;
    }

    private function startSession(int|string $id): void
    {
        session()->regenerate(true);
        session()->set('accountId', $id);
    }

    private function success(UserModel $users): ResponseInterface
    {
        return $this->response->noCache()->setJSON(['ok' => true, 'user' => $users->sessionProfile(), 'csrf' => csrf_hash()]);
    }

    private function error(string $message, int $status = 422): ResponseInterface
    {
        return $this->response->noCache()->setStatusCode($status)->setJSON(['ok' => false, 'error' => $message, 'csrf' => csrf_hash()]);
    }
}
