<?php

namespace App\Libraries;

use App\Models\VerificationEmailLimit;
use DomainException;
use Throwable;

class EmailVerification
{
    public const SESSION_KEY = 'pendingEmailVerification';
    private const CODE_LIFETIME = 120;
    private const DRAFT_LIFETIME = 3600;
    private const ATTEMPTS = 5;

    public function status(): ?array
    {
        $draft = $this->pending();
        if ($draft === null) {
            return null;
        }

        return [
            'id'         => $draft['id'],
            'purpose'    => $draft['purpose'],
            'email'      => $draft['email'],
            'expiresIn'  => $draft['attempts'] > 0 ? max(0, $draft['expiresAt'] - time()) : 0,
            'retryAfter' => max(0, $draft['resendAt'] - time()),
        ];
    }

    public function begin(array $details): array
    {
        $existing = $this->pending();
        if ($existing !== null && $existing['purpose'] === $details['purpose'] && $existing['email'] === $details['email']) {
            // A duplicate form submission cannot change what the already-sent code confirms.
            return $this->send($existing);
        }

        return $this->send($details + [
            'id'         => bin2hex(random_bytes(16)),
            'draftUntil' => time() + self::DRAFT_LIFETIME,
            'resendAt'   => 0,
            'expiresAt'  => 0,
            'attempts'   => 0,
        ]);
    }

    public function resend(string $id): array
    {
        return $this->send($this->forId($id));
    }

    public function cancel(string $id): void
    {
        $this->forId($id);
        $this->clear();
    }

    public function clear(): void
    {
        session()->remove(self::SESSION_KEY);
    }

    /** Check the code and consume it before making the account change. */
    public function confirm(string $id, string $code): array
    {
        $draft = $this->forId($id);
        if ($draft['expiresAt'] <= time()) {
            throw new DomainException('This code has expired. Request a new code.', 422);
        }
        if ($draft['attempts'] < 1) {
            throw new DomainException('Too many incorrect codes. Request a new code.', 422);
        }
        if (! preg_match('/^[0-9]{4}$/D', $code)) {
            throw new DomainException('Enter the four-digit code.', 422);
        }
        if (! password_verify($code, $draft['codeHash'])) {
            $draft['attempts']--;
            session()->set(self::SESSION_KEY, $draft);
            throw new DomainException($draft['attempts']
                ? 'That code is incorrect.'
                : 'Too many incorrect codes. Request a new code.', 422);
        }

        $this->clear();
        return $draft;
    }

    private function pending(): ?array
    {
        $draft = session()->get(self::SESSION_KEY);
        $accountId = session()->get('accountId');
        if ($draft !== null && ($draft['draftUntil'] <= time() || $draft['signedInId'] !== $accountId)) {
            $this->clear();
            return null;
        }
        return $draft;
    }

    private function forId(string $id): array
    {
        $draft = $this->pending();
        if ($draft === null || ! hash_equals($draft['id'], $id)) {
            throw new DomainException('This verification session has ended. Start again.', 409);
        }
        return $draft;
    }

    private function send(array $draft): array
    {
        try {
            $retry = max(0, $draft['resendAt'] - time());
            if (! $retry) {
                $retry = (new VerificationEmailLimit())->reserve($draft['email']);
            }
        } catch (Throwable) {
            log_message('error', 'EventsHub could not reserve a verification email send.');
            return ['status' => 503, 'error' => 'Could not request an email. Please try again.'];
        }
        if ($retry) {
            $draft['resendAt'] = time() + $retry;
            session()->set(self::SESSION_KEY, $draft);
            return ['status' => 429, 'error' => 'Please wait before requesting another code.'];
        }

        $draft['resendAt'] = time() + VerificationEmailLimit::COOLDOWN;
        // Preserve a still-valid code if SMTP fails on a resend.
        session()->set(self::SESSION_KEY, $draft);
        do {
            $code = str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);
        } while (isset($draft['codeHash']) && password_verify($code, $draft['codeHash']));

        if (! (new VerificationMailer())->send($draft['email'], $code)) {
            return ['status' => 503, 'error' => 'Could not send the email. Please try again.'];
        }

        $draft['codeHash'] = password_hash($code, PASSWORD_ARGON2ID);
        $draft['expiresAt'] = time() + self::CODE_LIFETIME;
        $draft['draftUntil'] = max($draft['draftUntil'], $draft['expiresAt']);
        $draft['attempts'] = self::ATTEMPTS;
        session()->set(self::SESSION_KEY, $draft);

        return ['status' => 200];
    }
}
