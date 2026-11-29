<?php

namespace App\Libraries;

use Config\Email;
use Throwable;

class VerificationMailer
{
    public function send(string $recipient, string $code): bool
    {
        $config = config(Email::class);
        if ($config->protocol !== 'smtp' || $config->fromEmail === '' || $config->SMTPHost === '') {
            log_message('error', 'EventsHub verification email requires SMTP configuration.');
            return false;
        }

        try {
            $email = service('email', $config, false);
            $email->setFrom($config->fromEmail, $config->fromName ?: 'EventsHub');
            $email->setTo($recipient);
            $email->setSubject('Your EventsHub verification code');
            $email->setMessage("Your EventsHub verification code is {$code}.\n\n"
                . "It expires in 2 minutes. If you did not request this code, you can ignore this email.");
            if ($email->send()) {
                return true;
            }
        } catch (Throwable) {
            // The SMTP debugger can include the message and authentication exchange.
        }

        log_message('error', 'EventsHub verification email could not be sent.');
        return false;
    }
}
