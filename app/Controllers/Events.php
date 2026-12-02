<?php

namespace App\Controllers;

use App\Libraries\EventTicketMailer;
use App\Models\EventDiscovery;
use App\Models\EventReview;
use App\Models\EventWorkspace;
use App\Models\Notification;
use App\Models\UserModel;
use CodeIgniter\Database\BaseConnection;
use CodeIgniter\HTTP\ResponseInterface;
use DomainException;
use Throwable;

class Events extends BaseController
{
    private BaseConnection $db;

    public function token(): ResponseInterface
    {
        $id = session()->get('accountId');
        return $this->reply(['userId' => $id ? 'db-user-' . $id : null]);
    }

    public function state(): ResponseInterface
    {
        return $this->reply(['state' => (new EventWorkspace())->forUser((int) session()->get('accountId'))]);
    }

    public function checker(string $eventId): ResponseInterface
    {
        $userId = (int) session()->get('accountId');
        if (! $userId) {
            return $this->reply(['error' => 'Sign in to open Checker.'], 401);
        }

        $this->db = db_connect();
        $event = $this->db->table('events')->select('date, start_time, registration_status, approval_exempt')
            ->where(['id' => $eventId, 'organizer_id' => $userId, 'removed_at' => null])->get()->getRowArray();
        if ($event === null) {
            return $this->reply(['error' => 'Only the event organizer can open Checker.'], 404);
        }

        return $this->reply(['open' => $this->canOpenChecker($eventId, $event)]);
    }

    public function checkerLookup(string $eventId): ResponseInterface
    {
        $userId = (int) session()->get('accountId');
        if (! $userId) {
            return $this->reply(['error' => 'Sign in to scan attendee tickets.'], 401);
        }
        $data = json_decode($this->request->getBody() ?? '', true);
        $token = $data['token'] ?? null;
        if (! is_string($token) || ! preg_match('/^[a-f0-9]{48}$/D', $token)) {
            return $this->reply(['registration' => null]);
        }

        $this->db = db_connect();
        $event = $this->db->table('events')->select('date, start_time, end_time, archived_at, auto_archive_exempt, registration_status, approval_exempt')
            ->where(['id' => $eventId, 'organizer_id' => $userId, 'removed_at' => null])->get()->getRowArray();
        if ($event === null) {
            return $this->reply(['error' => 'Only the event organizer can scan tickets.'], 404);
        }
        if ($event['archived_at'] !== null || (! $event['auto_archive_exempt'] && $this->hasEnded($event))
            || ! $this->canOpenChecker($eventId, $event)) {
            return $this->reply(['error' => 'Checker is not open for this event.'], 409);
        }

        $registration = $this->db->table('event_registrations')->select('id, name, checked_in_at')
            ->where(['event_id' => $eventId, 'token' => $token])->get()->getRowArray();
        return $this->reply(['registration' => $registration === null ? null : [
            'id' => (string) $registration['id'],
            'name' => $registration['name'],
            'checkedIn' => $registration['checked_in_at'] !== null,
        ]]);
    }

    private function canOpenChecker(string $eventId, array $event): bool
    {
        $review = (new EventReview($this->db))->latest($eventId);
        $state = EventReview::state($review['status'] ?? null, $event['registration_status'], (bool) $event['approval_exempt']);

        return EventReview::canPublish($state) && EventDiscovery::hasStarted($event);
    }

    public function assignees(): ResponseInterface
    {
        $response = $this->response->noCache();
        $users = new UserModel();
        $user = $users->sessionProfile();
        if ($user === null) {
            return $response->setStatusCode(401)->setJSON(['error' => 'Sign in to search for members.']);
        }

        $query = $this->request->getGet('q');
        $terms = is_string($query) && strlen($query) <= 320 && mb_strlen($query) <= 80
            ? preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY)
            : false;
        if (! $terms) {
            return $response->setJSON(['members' => []]);
        }

        $excluded = [];
        foreach ((array) $this->request->getGet('exclude') as $id) {
            if (is_string($id) && preg_match('/^db-user-([1-9][0-9]{0,19})$/D', $id, $match)) {
                $excluded[] = $match[1];
            }
        }
        if (! service('throttler')->check('assignees-' . $user['id'], 60, 60)) {
            return $response->setStatusCode(429)->setJSON(['error' => 'Too many searches. Wait a moment and try again.']);
        }
        session()->close();

        return $response->setJSON(['members' => $users->searchAssignees($terms, $excluded)]);
    }

    public function create(): ResponseInterface
    {
        return $this->write('create');
    }

    public function change(string $eventId, string $action): ResponseInterface
    {
        return $this->write($action, $eventId);
    }

    public function attend(string $eventId): ResponseInterface
    {
        $session = session();
        $userId = (int) $session->get('accountId');
        if (! $userId) {
            $accountPath = parse_url(site_url('account'), PHP_URL_PATH);
            return $this->response->noCache()->redirect($accountPath . '?register=' . $eventId, 'location', 303);
        }

        $token = null;
        $db = db_connect();
        $db->transException(true)->transBegin();
        try {
            // Use the same event lock as Open/Close and organizer roster edits.
            $event = $db->query('SELECT title, date, start_time, end_time, venue, registration_status, archived_at, removed_at FROM events WHERE id=? FOR UPDATE', [$eventId])->getRowArray();
            if (! $event || $event['removed_at'] !== null || $event['registration_status'] === 'private') {
                throw new DomainException('This event is not available.');
            }
            if (! (new EventDiscovery())->isRegistered($eventId, $userId)) {
                if ($event['archived_at'] !== null || $event['registration_status'] !== 'open' || EventDiscovery::hasStarted($event)) {
                    throw new DomainException('Registration for this event is closed.');
                }
                if ((new EventWorkspace())->canAccess($eventId, $userId)) {
                    throw new DomainException('You are already on the organizing team for this event.');
                }
                $user = $db->table('users')->select('name, email, email_verified_at')->where('id', $userId)->get()->getRowArray();
                if (! $user) {
                    throw new DomainException('Sign in again before registering.');
                }
                $token = bin2hex(random_bytes(24));
                $db->table('event_registrations')->insert([
                    'event_id' => $eventId, 'user_id' => $userId, 'name' => $user['name'],
                    'token' => $token,
                ]);
                (new Notification($db))->send([$userId], 'Registration confirmed', $event['title'], "events/{$eventId}/info");
            }
            if (! $db->transStatus() || ! $db->transCommit()) {
                throw new \RuntimeException('Registration transaction failed.');
            }
        } catch (Throwable $e) {
            $db->transRollback();
            $token = null;
            if ($e instanceof DomainException) {
                $session->setFlashdata('registrationError', $e->getMessage());
            } else {
                log_message('error', 'Registration failed: {error}', ['error' => $e->getMessage()]);
                $session->setFlashdata('registrationError', 'Could not register. Please try again.');
            }
        }

        // Send once, after the new registration is committed and the event lock is released.
        if ($token !== null) {
            $sent = $user['email_verified_at'] !== null
                && (new EventTicketMailer())->send($user['email'], $user['name'], $event, $token);
            $session->setFlashdata('registrationTicket', ['eventId' => $eventId, 'sent' => $sent]);
        }

        return $this->response->noCache()->redirect(parse_url(site_url("events/{$eventId}/info"), PHP_URL_PATH), 'location', 303);
    }

    private function write(string $action, ?string $eventId = null): ResponseInterface
    {
        $userId = (int) session()->get('accountId');
        if (! $userId) {
            return $this->reply(['error' => 'Sign in to save changes.'], 401);
        }
        $this->db = db_connect();
        $this->db->transException(true)->transBegin();
        try {
            $data = $this->request->getJSON(true);
            if (! is_array($data)) {
                throw new DomainException('Invalid event request.');
            }
            if ($eventId === null) {
                $id = $this->createEvent($userId, $data);
            } else {
                $event = $this->db->query('SELECT organizer_id, title, date, start_time, end_time, registration_status, archived_at, removed_at,
                    auto_archive_exempt, approval_exempt FROM events WHERE id=? FOR UPDATE', [$eventId])->getRowArray();
                if (! $event || (int) $event['organizer_id'] !== $userId) {
                    throw new DomainException('Only the event organizer can change this event.', 403);
                }
                if ($event['removed_at'] !== null) {
                    throw new DomainException('This event has been removed from your archive.', 409);
                }
                if ($action === 'remove-archived') {
                    $this->removeArchived($eventId, $event, $data);
                    $id = $eventId;
                } elseif ($action === 'delete-draft') {
                    $this->deleteDraft($eventId, $event);
                    $id = $eventId;
                } elseif ($action === 'archive-status') {
                    $this->changeArchiveStatus($eventId, $event, $data);
                    $id = $eventId;
                } elseif ($event['archived_at'] !== null || (! $event['auto_archive_exempt'] && $this->hasEnded($event))) {
                    throw new DomainException('This event is archived. Restore it before making changes.', 409);
                } elseif ($action === 'check-in') {
                    if (! $this->canOpenChecker($eventId, $event)) {
                        throw new DomainException('Checker opens when an approved event reaches its scheduled start.', 409);
                    }
                    $id = $this->changeEvent($eventId, $action, $data);
                } elseif ($action === 'registration-status') {
                    $this->changeRegistrationStatus($eventId, $event, $data);
                    $id = $eventId;
                } elseif (in_array($action, ['edit-details', 'submit-review', 'withdraw-review'], true)) {
                    $this->changeReview($eventId, $event, $action, $data);
                    $id = $eventId;
                } else {
                    $id = $this->changeEvent($eventId, $action, $data);
                }
            }
            $workspace = new EventWorkspace();
            if ($eventId !== null && in_array($action, ['register', 'check-in'], true)) {
                $counts = $workspace->attendanceTotals([$eventId])[$eventId];
                // Normally send one record. Catch up this event if another desk also made changes.
                $refreshRoster = isset($data['knownRegistered'], $data['knownCheckedIn'])
                    && ($data['knownRegistered'] !== $counts['registered'] - (int) ($action === 'register')
                        || $data['knownCheckedIn'] !== $counts['total'] - (int) ($action === 'check-in'));
                $rosterChange = $workspace->roster($eventId, $refreshRoster ? null : $id);
                $rosterChange['attendance'] = $counts;
                $rosterChange['replace'] = $refreshRoster;
            }
            if (! $this->db->transStatus() || ! $this->db->transCommit()) {
                throw new \RuntimeException('Event transaction failed.');
            }
        } catch (Throwable $e) {
            $this->db->transRollback();
            if ($e instanceof DomainException) {
                return $this->reply(['error' => $e->getMessage()], $e->getCode() ?: 422);
            }
            log_message('error', 'Event save failed: {error}', ['error' => $e->getMessage()]);
            return $this->reply(['error' => 'Could not save the changes. Please try again.'], 500);
        }
        if (isset($rosterChange)) {
            return $this->reply(['id' => (string) $id, 'rosterChange' => $rosterChange]);
        }
        return $this->reply(['id' => (string) $id, 'state' => $workspace->forUser($userId)]);
    }

    private function deleteDraft(string $eventId, array $event): void
    {
        if ($event['registration_status'] !== 'private' || $event['approval_exempt']
            || (new EventReview($this->db))->latest($eventId) !== null) {
            throw new DomainException('Only private drafts that have never been submitted for approval can be deleted.', 409);
        }
        if ($this->db->table('event_registrations')->select('id')->where('event_id', $eventId)->limit(1)->get()->getRowArray()) {
            throw new DomainException('This draft has attendee records and cannot be deleted. You can archive it instead.', 409);
        }
        $this->db->table('events')->where('id', $eventId)->delete();
    }

    private function removeArchived(string $eventId, array $event, array $data): void
    {
        if ($event['archived_at'] === null) {
            throw new DomainException('Archive this event before removing it from your archive.', 409);
        }
        if (($data['confirmedTitle'] ?? null) !== $event['title']) {
            throw new DomainException('The event title has changed. Refresh the page and confirm again.', 409);
        }
        $this->db->table('events')->where(['id' => $eventId, 'removed_at' => null])
            ->update(['removed_at' => gmdate('Y-m-d H:i:s')]);
    }

    private function changeArchiveStatus(string $eventId, array $event, array $data): void
    {
        $archive = $data['archived'] ?? null;
        if (! is_bool($archive)) {
            throw new DomainException('Choose whether to archive or restore the event.');
        }
        if ($archive === ($event['archived_at'] !== null)) {
            return;
        }
        $changes = [
            'archived_at' => $archive ? gmdate('Y-m-d H:i:s') : null,
            // A restored finished event stays active so the organizer can make corrections.
            'auto_archive_exempt' => (int) (! $archive && $this->hasEnded($event)),
        ];
        if ($archive && $event['registration_status'] === 'open') {
            $changes['registration_status'] = 'closed';
        }
        $this->db->table('events')->where('id', $eventId)->update($changes);
    }

    private function hasEnded(array $event): bool
    {
        return EventDiscovery::scheduledEnd($event['date'], $event['end_time'])->getTimestamp() <= time();
    }

    private function changeRegistrationStatus(string $eventId, array $event, array $data): void
    {
        $open = $data['open'] ?? null;
        if (! is_bool($open)) {
            throw new DomainException('Choose whether to open or close registration.');
        }
        if ($open && EventDiscovery::hasStarted($event)) {
            throw new DomainException('Registration can only open before the event starts.');
        }
        if ($open) {
            $review = (new EventReview($this->db))->latest($eventId);
            $state = EventReview::state($review['status'] ?? null, $event['registration_status'], (bool) $event['approval_exempt']);
            if (! EventReview::canPublish($state)) {
                throw new DomainException('A campus admin must approve this event before registration can open.', 409);
            }
            if ($event['registration_status'] === 'open') {
                return;
            }
            // The event row is already locked, including for task edits and status changes.
            $blocker = $this->db->table('event_tasks')->select('id')
                ->where(['event_id' => $eventId, 'required_for_registration' => 1, 'status !=' => 'Completed'])
                ->get(1)->getRowArray();
            if ($blocker !== null) {
                throw new DomainException('Complete the tasks marked Required before registration. Refresh to see the current blockers.', 409);
            }
        }
        if (! $open && $event['registration_status'] === 'private') {
            return;
        }
        $this->db->table('events')->where('id', $eventId)->update(['registration_status' => $open ? 'open' : 'closed']);
    }

    private function changeReview(string $eventId, array $event, string $action, array $data): void
    {
        $review = (new EventReview($this->db))->latest($eventId);
        if (($data['reviewId'] ?? '') !== (string) ($review['id'] ?? '')) {
            throw new DomainException('The review has changed. Refresh this page and try again.', 409);
        }
        if ($event['registration_status'] !== 'private') {
            throw new DomainException('This event has already been published.', 409);
        }
        $state = EventReview::state($review['status'] ?? null, $event['registration_status'], (bool) $event['approval_exempt']);
        if ($action === 'withdraw-review') {
            if ($state !== 'pending') {
                throw new DomainException('Only a pending submission can be withdrawn.', 409);
            }
            $this->db->table('event_reviews')->where('id', $review['id'])->update(['status' => 'withdrawn']);
            return;
        }
        if ($state === EventReview::EXEMPT && $action !== 'edit-details') {
            throw new DomainException('This event does not require approval.', 409);
        }
        if (! in_array($state, ['draft', 'changes_requested', EventReview::EXEMPT], true)) {
            throw new DomainException('Only drafts and events with requested changes can be edited or submitted.', 409);
        }
        if ($action === 'edit-details') {
            $details = $this->eventDetails($data);
            if ($event['auto_archive_exempt'] && ! $this->hasEnded($details)) {
                $details['auto_archive_exempt'] = 0;
            }
            $this->db->table('events')->where('id', $eventId)->update($details);
            return;
        }
        $this->submitReview($eventId, $event);
    }

    private function submitReview(string $eventId, array $event): void
    {
        if (EventDiscovery::hasStarted($event)) {
            throw new DomainException('Set a future start time before submitting this event.', 422);
        }
        $this->db->table('event_reviews')->insert([
            'event_id' => $eventId,
            'submitted_at' => gmdate('Y-m-d H:i:s'),
        ]);
        $reviewId = $this->db->insertID();
        $reviewers = $this->db->table('users')->select('id')->where('is_admin', 1)
            ->where('email_verified_at IS NOT NULL', null, false)->where('id !=', $event['organizer_id'])
            ->get()->getResultArray();
        (new Notification($this->db))->send(array_column($reviewers, 'id'), 'Event review needed',
            'An organizer submitted an event for campus review.', "admin/reviews#review-{$reviewId}");
    }

    private function createEvent(int $owner, array $data): string
    {
        $key = $this->text($data, 'requestKey', 64, true);
        // Serialize retries for this organizer; a lost response must not create another event.
        $organizer = $this->db->query('SELECT is_admin, email_verified_at FROM users WHERE id=? FOR UPDATE', [$owner])->getRowArray();
        if ($organizer === null) {
            throw new DomainException('Sign in again before creating an event.', 401);
        }
        $existing = $this->db->table('events')->where(['organizer_id' => $owner, 'request_key' => $key])->get()->getRowArray();
        if ($existing) {
            return (string) $existing['id'];
        }
        $event = $data['event'] ?? [];
        if (! is_array($event)) {
            throw new DomainException('Invalid event details.');
        }
        $approvalExempt = UserModel::isVerifiedAdmin($organizer);
        $details = $this->eventDetails($event) + [
            'budget_cents' => $this->number($event, 'budgetCents', 1),
            'organizer_id' => $owner, 'request_key' => $key, 'created_at' => gmdate('Y-m-d H:i:s'),
            'approval_exempt' => (int) $approvalExempt,
        ];
        $this->db->table('events')->insert($details);
        $eventId = (string) $this->db->insertID();
        $requirementIds = [];
        foreach ($this->items($data, 'requirements') as $item) {
            $key = $this->text($item, 'id', 100, true);
            if (isset($requirementIds[$key])) {
                throw new DomainException('A requirement appears twice.');
            }
            $this->db->table('event_requirements')->insert([
                'event_id' => $eventId, 'name' => $this->text($item, 'name', 255, true),
                'description' => $this->text($item, 'description'), 'catalog_id' => $this->text($item, 'catalogId', 100),
                'cost_cents' => $this->number($item, 'costCents'), 'deadline' => $this->date($item, 'deadline'),
            ]);
            $requirementIds[$key] = $this->db->insertID();
        }
        foreach ($this->items($data, 'tasks') as $item) {
            $key = $this->text($item, 'requirementId', 100);
            if ($key !== '' && ! isset($requirementIds[$key])) {
                throw new DomainException('A task refers to an unknown requirement.');
            }
            $this->saveTask($eventId, $item, null, $requirementIds[$key] ?? null);
        }
        if (! $approvalExempt && ($data['submitForReview'] ?? false) === true) {
            $this->submitReview($eventId, $details);
        }
        return $eventId;
    }

    private function eventDetails(array $event): array
    {
        $start = $this->text($event, 'startTime', 5, true);
        $end = $this->text($event, 'endTime', 5);
        $time = '/^(?:[01]\d|2[0-3]):[0-5]\d$/D';
        if (! preg_match($time, $start) || ($end !== '' && (! preg_match($time, $end) || $end < $start))) {
            throw new DomainException('Check the event start and end times.');
        }
        return [
            'title' => $this->text($event, 'title', 255, true), 'venue' => $this->text($event, 'venue', 255, true),
            'description' => $this->text($event, 'description'), 'category' => $this->text($event, 'category', 80, true),
            'date' => $this->date($event, 'date', true), 'start_time' => $start, 'end_time' => $end ?: null,
            'attendees' => array_key_exists('attendees', $event) && $event['attendees'] === null
                ? null : $this->number($event, 'attendees', 0, 4294967295),
        ];
    }

    private function changeEvent(string $eventId, string $action, array $data): string
    {
        if (in_array($action, ['add-plan-task', 'confirm-plan-coverage'], true)) {
            return $this->resolvePlanGap($eventId, $action, $data);
        }
        if ($action === 'add-task') {
            return $this->saveTask($eventId, $data);
        }
        if ($action === 'register') {
            $this->db->table('event_registrations')->insert(['event_id' => $eventId, 'name' => $this->text($data, 'name', 100, true),
                'token' => bin2hex(random_bytes(24))]);
            return (string) $this->db->insertID();
        }
        $id = $this->text($data, 'id', 20, true);
        if (! ctype_digit($id)) {
            throw new DomainException('Invalid record ID.');
        }
        $table = match ($action) {
            'edit-task', 'task-status', 'delete-task' => 'event_tasks',
            'requirement' => 'event_requirements',
            'check-in' => 'event_registrations',
            default => throw new DomainException('Unknown event action.', 404),
        };
        $where = ['event_id' => $eventId, 'id' => $id];
        $record = $this->db->table($table)->where($where)->get()->getRowArray();
        if (! $record) {
            throw new DomainException('The record was not found in this event.', 404);
        }
        $row = $this->db->table($table)->where($where);
        switch ($action) {
            case 'edit-task':
                return $this->saveTask($eventId, $data, $id);
            case 'delete-task':
                $row->delete();
                break;
            case 'task-status':
                $status = $data['status'] ?? null;
                if (! in_array($status, ['Todo', 'Completed'], true)) {
                    throw new DomainException('Invalid task status.');
                }
                $row->update(['status' => $status]);
                break;
            case 'requirement':
                if (! is_bool($data['done'] ?? null)) {
                    throw new DomainException('Invalid requirement status.');
                }
                $row->update(['done' => (int) $data['done']]);
                break;
            case 'check-in':
                if (! in_array($data['method'] ?? null, ['qr', 'search'], true)) {
                    throw new DomainException('Invalid check-in method.');
                }
                if ($record['checked_in_at'] !== null) {
                    throw new DomainException('This attendee has already been checked in.', 409);
                }
                $row->update(['checked_in_at' => gmdate('Y-m-d H:i:s'), 'check_in_method' => $data['method']]);
        }
        return $id;
    }

    private function resolvePlanGap(string $eventId, string $action, array $data): string
    {
        $requirementId = $this->text($data, 'requirementId', 20, true);
        if (! ctype_digit($requirementId) || ! $this->db->table('event_requirements')
            ->where(['id' => $requirementId, 'event_id' => $eventId])->countAllResults()) {
            throw new DomainException('The requirement was not found in this event.', 404);
        }
        $coverage = $this->db->table('event_plan_coverage');
        $existing = $coverage->where('requirement_id', $requirementId)->get()->getRowArray();
        $tasks = $this->db->table('event_tasks');

        if ($action === 'confirm-plan-coverage') {
            $taskId = $this->text($data, 'taskId', 20, true);
            if (! ctype_digit($taskId) || ! $tasks->where(['id' => $taskId, 'event_id' => $eventId])->countAllResults()) {
                throw new DomainException('That task is no longer available. Check the plan again.', 404);
            }
            if ($existing && (string) $existing['task_id'] === $taskId) {
                return $taskId;
            }
        }
        if ($existing) {
            throw new DomainException('This requirement is already covered. Check the plan again.', 409);
        }
        if ($action === 'add-plan-task') {
            $title = $this->text($data, 'title', 255, true);
            if ($tasks->where(['event_id' => $eventId, 'title' => $title])->countAllResults()) {
                throw new DomainException('A task with this title already exists. Confirm coverage or use a different title.', 409);
            }
            $taskId = $this->saveTask($eventId, $data, null, $requirementId);
        }

        $coverage->insert(['requirement_id' => $requirementId, 'task_id' => $taskId]);
        return $taskId;
    }

    private function saveTask(string $eventId, array $data, ?string $id = null, int|string|null $requirement = null): string
    {
        $task = ['title' => $this->text($data, 'title', 255, true), 'description' => $this->text($data, 'description'),
            'due_date' => $this->date($data, 'dueDate'), 'budget_cents' => $this->number($data, 'budgetCents')];
        if (array_key_exists('requiredForRegistration', $data)) {
            if (! is_bool($data['requiredForRegistration'])) {
                throw new DomainException('Choose whether the task is required before registration.');
            }
            $task['required_for_registration'] = (int) $data['requiredForRegistration'];
        }
        $previousAssignees = [];
        $dueDateChanged = false;
        if ($id === null) {
            $this->db->table('event_tasks')->insert($task + ['event_id' => $eventId, 'requirement_id' => $requirement,
                'instructions' => $this->text($data, 'instructions')]);
            $id = (string) $this->db->insertID();
        } else {
            $previousTask = $this->db->table('event_tasks')->select('due_date')->where('id', $id)->get()->getRowArray();
            $dueDateChanged = $previousTask['due_date'] !== $task['due_date'];
            $previousAssignees = array_column($this->db->table('task_assignees')->select('user_id')
                ->where('task_id', $id)->get()->getResultArray(), 'user_id');
            $this->db->table('event_tasks')->where(['id' => $id, 'event_id' => $eventId])->update($task);
            $this->db->table('task_assignees')->where('task_id', $id)->delete();
        }
        $ids = $data['assigneeIds'] ?? [];
        if (! is_array($ids) || ! array_is_list($ids)) {
            throw new DomainException('Select valid assignees.');
        }
        $users = [];
        foreach ($ids as $value) {
            if (! is_string($value) || ! preg_match('/^db-user-([1-9][0-9]*)$/D', $value, $match)) {
                throw new DomainException('Select a registered account.');
            }
            $users[$match[1]] = true;
        }
        if ($users && $this->db->table('users')->whereIn('id', array_keys($users))->countAllResults() !== count($users)) {
            throw new DomainException('An assigned account no longer exists.');
        }
        $emails = $this->text($data, 'assigneeEmails', 2000);
        foreach (preg_split('/[,;\s]+/', strtolower($emails), -1, PREG_SPLIT_NO_EMPTY) as $email) {
            $user = $this->db->table('users')->select('id')->where('email', $email)->get()->getRowArray();
            if (! $user) {
                throw new DomainException('No registered account matches ' . $email . '.');
            }
            $users[$user['id']] = true;
        }
        foreach (array_keys($users) as $userId) {
            $this->db->table('task_assignees')->insert(['task_id' => $id, 'user_id' => $userId]);
        }
        $recipients = array_diff(array_keys($users), [(int) session()->get('accountId')]);
        $newAssignees = array_diff($recipients, $previousAssignees);
        $notifications = new Notification($this->db);
        $path = "events/{$eventId}/tasks#task-{$id}";
        $notifications->send($newAssignees, 'New task assigned', $task['title'], $path);
        if ($dueDateChanged) {
            $message = $task['title'] . ($task['due_date'] === null ? ' — due date removed.' : ' — now due ' . $task['due_date'] . '.');
            $notifications->send(array_intersect($recipients, $previousAssignees), 'Task due date changed', $message, $path);
        }
        return $id;
    }

    private function items(array $data, string $key): array
    {
        $items = $data[$key] ?? [];
        if (! is_array($items) || ! array_is_list($items) || count($items) > 500 || array_filter($items, static fn ($row) => ! is_array($row))) {
            throw new DomainException("Invalid {$key} list.");
        }
        return $items;
    }

    private function text(array $data, string $key, int $max = 10000, bool $required = false): string
    {
        $value = $data[$key] ?? '';
        if (! is_string($value) || mb_strlen($value) > $max || ($required && trim($value) === '')) {
            throw new DomainException("Check the {$key} field (maximum {$max} characters).");
        }
        return trim($value);
    }

    private function number(array $data, string $key, int $min = 0, int $max = 9007199254740991): int
    {
        $value = $data[$key] ?? 0;
        if (! is_int($value) || $value < $min || $value > $max) {
            throw new DomainException("Invalid {$key} amount.");
        }
        return $value;
    }

    private function date(array $data, string $key, bool $required = false): ?string
    {
        $value = $this->text($data, $key, 10, $required);
        if ($value === '') {
            return null;
        }
        if (! preg_match('/^([1-9]\d{3})-(\d{2})-(\d{2})$/D', $value, $parts) || ! checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
            throw new DomainException("Invalid {$key} date.");
        }
        return $value;
    }

    private function reply(array $data, int $status = 200): ResponseInterface
    {
        return $this->response->noCache()->setStatusCode($status)->setJSON($data + ['csrf' => csrf_hash()]);
    }
}
