<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table = 'users';
    protected $allowedFields = ['name', 'email', 'password_hash', 'created_at', 'last_login_at', 'email_verified_at'];

    public function sessionProfile(): ?array
    {
        $id = session()->get('accountId');
        if ($id === null) {
            return null;
        }
        $user = $this->select('id, name, email')->find($id);
        if ($user === null) {
            session()->remove('accountId');
            return null;
        }
        // Event and task records use string IDs.
        $user['id'] = 'db-user-' . $user['id'];
        return $user;
    }
}
