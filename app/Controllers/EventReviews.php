<?php

namespace App\Controllers;

use App\Models\EventReview;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use DomainException;
use Throwable;

class EventReviews extends BaseController
{
    public function decide(string $eventId): ResponseInterface
    {
        $reviewer = (new UserModel())->sessionProfile();
        if (empty($reviewer['isAdmin'])) {
            return $this->response->noCache()->setStatusCode(404)->setBody('Page not found.');
        }

        $session = session();
        $reviewId = $this->request->getPost('reviewId');
        $decision = $this->request->getPost('decision');
        $note = $this->request->getPost('note') ?? '';
        try {
            if (! is_string($reviewId) || strlen($reviewId) > 20 || ! ctype_digit($reviewId)
                || ! is_string($decision) || ! is_string($note)) {
                throw new DomainException('Invalid review submission.');
            }
            (new EventReview(db_connect()))->decide($eventId, $reviewId, (int) $session->get('accountId'), $decision, trim($note));
            $session->setFlashdata('adminReviewNotice', $decision === 'approved'
                ? 'Event approved. The organizer can now open registration.'
                : 'Changes requested. The organizer can see your feedback in Event Details.');
        } catch (DomainException $error) {
            $session->setFlashdata('adminReviewError', $error->getMessage());
        } catch (Throwable $error) {
            log_message('error', 'Event review failed: {error}', ['error' => $error->getMessage()]);
            $session->setFlashdata('adminReviewError', 'Could not save the review. Please try again.');
        }

        return $this->response->noCache()->redirect(site_url('admin/reviews'), 'location', 303);
    }
}
