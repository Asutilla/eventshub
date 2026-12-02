<?php

namespace App\Models;

use CodeIgniter\Database\BaseBuilder;
use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table = 'users';
    protected $allowedFields = ['name', 'email', 'gender', 'password_hash', 'created_at', 'last_login_at', 'email_verified_at'];

    public function searchAssignees(array $terms, array $excluded): array
    {
        $query = self::selectAssigneeProfiles($this->db->table('users u'));
        foreach ($terms as $term) {
            // Match a literal prefix at the start of any part of the name.
            $pattern = '(^|[[:space:][:punct:]])' . preg_quote($term);
            $query->where('u.name REGEXP ' . $this->db->escape($pattern), null, false);
        }
        if ($excluded !== []) {
            $query->whereNotIn('u.id', $excluded);
        }

        $rows = $query->orderBy('u.name')->orderBy('u.id')->limit(8)->get()->getResultArray();

        return array_map([self::class, 'assigneeProfile'], $rows);
    }

    public static function selectAssigneeProfiles(BaseBuilder $query): BaseBuilder
    {
        return $query->select('u.id, u.name, u.email')
            ->select('EXISTS (SELECT 1 FROM users namesake WHERE namesake.name = u.name AND namesake.id <> u.id) AS has_namesake', false);
    }

    public static function assigneeProfile(array $user): array
    {
        $profile = ['id' => 'db-user-' . $user['id'], 'name' => $user['name']];
        if ($user['has_namesake']) {
            $at = strrpos($user['email'], '@');
            if ($at !== false) {
                $local = substr($user['email'], 0, $at);
                $length = mb_strlen($local);
                $first = $length > 1 ? mb_substr($local, 0, 1) : '';
                $last = $length >= 5 ? mb_substr($local, -2) : '';
                $profile['emailHint'] = $first . '•••' . $last . substr($user['email'], $at);
            }
        }

        return $profile;
    }

    public function sessionProfile(): ?array
    {
        $id = session()->get('accountId');
        if ($id === null) {
            return null;
        }
        $user = $this->select('users.id, users.name, users.email, users.gender, users.is_admin, users.email_verified_at, p.version')
            ->join('user_profile_photos p', 'p.user_id = users.id', 'left')->find($id);
        if ($user === null) {
            session()->remove('accountId');
            return null;
        }
        // Event and task records use string IDs.
        $user['id'] = 'db-user-' . $user['id'];
        $user['isAdmin'] = self::isVerifiedAdmin($user);
        $user['photoUrl'] = $user['version'] === null ? null
            : parse_url(site_url('account/photo'), PHP_URL_PATH) . '?v=' . $user['version'];
        unset($user['is_admin'], $user['email_verified_at'], $user['version']);
        return $user;
    }

    public static function isVerifiedAdmin(array $user): bool
    {
        return (bool) $user['is_admin'] && $user['email_verified_at'] !== null;
    }
}
