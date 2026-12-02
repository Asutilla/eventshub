<?php

namespace App\Models;

use CodeIgniter\Database\BaseConnection;
use DateTimeImmutable;
use DateTimeZone;
use DomainException;
use RuntimeException;
use Throwable;

class EventReview
{
    public const EXEMPT = 'approval_exempt';

    public function __construct(private BaseConnection $db)
    {
    }

    public function latest(string $eventId): ?array
    {
        return $this->db->table('event_reviews')->where('event_id', $eventId)
            ->orderBy('id', 'DESC')->limit(1)->get()->getRowArray();
    }

    public static function state(?string $status, string $registrationStatus, bool $approvalExempt = false): string
    {
        if ($approvalExempt) {
            return self::EXEMPT;
        }
        if ($status === null) {
            return $registrationStatus === 'private' ? 'draft' : 'previously_published';
        }
        return $status === 'withdrawn' ? 'draft' : $status;
    }

    public static function canPublish(string $state): bool
    {
        return in_array($state, ['approved', 'previously_published', self::EXEMPT], true);
    }

    public static function approvalTimestamp(string $state, ?string $reviewedAt): ?int
    {
        return $state === 'approved' && $reviewedAt !== null
            ? (new DateTimeImmutable($reviewedAt, new DateTimeZone('UTC')))->getTimestamp()
            : null;
    }

    public function queue(int $reviewerId, ?string $reviewId = null): array
    {
        $now = new DateTimeImmutable('now', new DateTimeZone(config('App')->appTimezone));
        $date = $now->format('Y-m-d');

        $query = $this->db->table('event_reviews r')
            ->select('r.id AS review_id, r.submitted_at, e.id AS event_id, e.title, e.description,
                e.date, e.start_time, e.end_time, e.venue, e.category, e.attendees, u.name AS organizer')
            ->select('EXISTS (SELECT 1 FROM event_reviews older WHERE older.event_id=r.event_id AND older.id<r.id) AS resubmitted', false)
            ->join('events e', 'e.id = r.event_id')->join('users u', 'u.id = e.organizer_id')
            ->where(['r.status' => 'pending', 'e.archived_at' => null, 'e.removed_at' => null, 'e.organizer_id !=' => $reviewerId])
            ->where('r.id=(SELECT id FROM event_reviews WHERE event_id=e.id ORDER BY id DESC LIMIT 1)', null, false)
            ->groupStart()->where('e.date >', $date)
                ->orGroupStart()->where('e.date', $date)->where('e.start_time >', $now->format('H:i:s'))->groupEnd()
            ->groupEnd();
        if ($reviewId !== null) {
            $query->where('r.id', $reviewId);
        }
        return $query->orderBy('e.date')->orderBy('e.start_time')->orderBy('r.id')->get()->getResultArray();
    }

    public function decide(string $eventId, string $reviewId, int $reviewerId, string $decision, string $note): void
    {
        if (! in_array($decision, ['approved', 'changes_requested'], true)) {
            throw new DomainException('Choose Approve or Request changes.');
        }
        if ($decision === 'changes_requested' && ($note === '' || mb_strlen($note) > 1000)) {
            throw new DomainException('Enter a reason of up to 1,000 characters.');
        }

        $this->db->transException(true)->transBegin();
        try {
            // Serialize decisions with the organizer's submission, edits, and publishing.
            $event = $this->db->query(
                'SELECT organizer_id, title, date, start_time, registration_status, archived_at, removed_at FROM events WHERE id=? FOR UPDATE',
                [$eventId]
            )->getRowArray();
            $reviewer = $this->db->query(
                'SELECT is_admin, email_verified_at FROM users WHERE id=? FOR UPDATE',
                [$reviewerId]
            )->getRowArray();
            if (empty($reviewer['is_admin']) || empty($reviewer['email_verified_at'])) {
                throw new DomainException('Only campus reviewers can decide on a submission.');
            }
            if (! $event || $event['archived_at'] !== null || $event['removed_at'] !== null || EventDiscovery::hasStarted($event)) {
                throw new DomainException('This event is no longer available for review.');
            }
            if ((int) $event['organizer_id'] === $reviewerId) {
                throw new DomainException('Another campus reviewer must review your event.');
            }

            $review = $this->latest($eventId);
            if (! $review || (string) $review['id'] !== $reviewId || $review['status'] !== 'pending') {
                throw new DomainException('This submission has changed. Review the current submission before deciding.');
            }

            $this->db->table('event_reviews')->where('id', $reviewId)->update([
                'status' => $decision,
                'reviewer_id' => $reviewerId,
                'reviewed_at' => gmdate('Y-m-d H:i:s'),
                'note' => $decision === 'changes_requested' ? $note : null,
            ]);
            (new Notification($this->db))->send([$event['organizer_id']],
                $decision === 'approved' ? 'Event approved' : 'Event changes requested',
                $event['title'] . ($decision === 'changes_requested' ? ': ' . $note : ''),
                "events/{$eventId}/details#eventReview"
            );
            if (! $this->db->transStatus() || ! $this->db->transCommit()) {
                throw new RuntimeException('Event review transaction failed.');
            }
        } catch (Throwable $error) {
            $this->db->transRollback();
            throw $error;
        }
    }
}
