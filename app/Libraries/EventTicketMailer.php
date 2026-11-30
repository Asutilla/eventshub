<?php

namespace App\Libraries;

use Config\Email;
use DateTimeImmutable;
use DateTimeZone;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use Throwable;

class EventTicketMailer
{
    public function send(string $recipient, string $attendee, array $event, string $token): bool
    {
        $config = config(Email::class);
        if ($config->protocol !== 'smtp' || $config->fromEmail === '' || $config->SMTPHost === '') {
            log_message('error', 'EventsHub ticket email requires SMTP configuration.');
            return false;
        }

        try {
            $timezone = new DateTimeZone(config('App')->appTimezone);
            $start = new DateTimeImmutable($event['date'] . ' ' . $event['start_time'], $timezone);
            $date = $start->format('l, F j, Y');
            $time = $start->format('g:i A');
            if ($event['end_time'] !== null) {
                $end = new DateTimeImmutable($event['date'] . ' ' . $event['end_time'], $timezone);
                $time .= ' – ' . $end->format('g:i A');
            }
            $time .= ' (' . $timezone->getName() . ')';

            $qr = new QrCode($token, errorCorrectionLevel: ErrorCorrectionLevel::Medium, size: 352, margin: 48);
            $png = (new PngWriter())->write($qr)->getString();

            $email = service('email', $config, false);
            $email->setFrom($config->fromEmail, $config->fromName ?: 'EventsHub');
            $email->setTo($recipient);
            $email->setSubject('Your EventsHub ticket: ' . str_replace(["\r", "\n"], ' ', $event['title']));
            $email->setMailType('html');

            // Embed both images so opening the ticket doesn't require a remote image request.
            $logoPath = FCPATH . 'images/eventshub-mark.png';
            $logoCid = $email->attach($logoPath, 'inline') === false ? false : $email->setAttachmentCID($logoPath);
            $email->attach($png, 'inline', 'check-in-qr.png', 'image/png');
            $qrCid = $email->setAttachmentCID('check-in-qr.png');
            $email->attach($png, 'attachment', 'EventsHub-ticket.png', 'image/png');

            $fallback = 'Can’t display your QR? Give the organizer your name at check-in.';
            $email->setMessage(view('emails/event_ticket', [
                'logoCid'  => $logoCid,
                'qrCid'    => $qrCid,
                'title'    => $event['title'],
                'attendee' => $attendee,
                'date'     => $date,
                'time'     => $time,
                'venue'    => $event['venue'],
                'fallback' => $fallback,
            ], ['saveData' => false]));
            $email->setAltMessage("{$event['title']}\nAdmit one · {$attendee}\n\n"
                . "{$date} · {$time}\n{$event['venue']}\n\n"
                . "Open the attached EventsHub-ticket.png and show the QR code at check-in.\n\n{$fallback}");

            if ($email->send()) {
                return true;
            }
        } catch (Throwable) {
            // Keep SMTP details, address, and the check-in token out of the logs.
        }

        log_message('error', 'EventsHub ticket email could not be sent.');
        return false;
    }
}
