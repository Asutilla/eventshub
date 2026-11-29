<?php

namespace App\Controllers;

use App\Libraries\EmailVerification;
use App\Models\UserModel;
use App\Models\EventWorkspace;
use App\Models\EventDiscovery;
use App\Models\EventListing;
use App\Models\EventCalendar;
use DateTimeImmutable;
use DateTimeZone;

/**
 * Render the requested page and pass its data to the shared layout.
 */
class Site extends BaseController
{
    private function render(string $view, string $title, string $activePage, array $extra = []): string
    {
        $this->response->noCache();
        return view('layouts/main', array_merge([
            'currentUser' => (new UserModel())->sessionProfile(),
            'workspace'   => null,
            'title'       => $title,
            'activePage'  => $activePage,
            'contentView' => $view,
            'eventId'     => '',
            'tab'         => 'details',
        ], $extra));
    }

    public function home(): string
    {
        $userId = (int) session()->get('accountId');
        $workspace = (new EventWorkspace())->forUser($userId);
        $studentEvents = $workspace['publicEvents'];
        // Keep chronological order within each group, with open registration first.
        usort($studentEvents, static fn (array $a, array $b): int => $b['registrationOpen'] <=> $a['registrationOpen']);
        $studentEvents = array_slice($studentEvents, 0, 4);

        $today = $this->today()->format('Y-m-d');
        $upcoming = array_values(array_filter(
            EventWorkspace::listedEvents($workspace),
            static fn (array $event): bool => $event['date'] >= $today
        ));
        $selectedId = $this->request->getGet('milestone');
        $selected = $upcoming[0] ?? null;
        foreach ($upcoming as $event) {
            if ($event['id'] === $selectedId) {
                $selected = $event;
                break;
            }
        }

        return $this->render('pages/home', 'EventsHub — Find campus events or organize your own', 'home', [
            'workspace'          => $workspace,
            'studentEvents'      => $studentEvents,
            'registeredEventIds' => (new EventDiscovery())->registeredEventIds($userId, array_column($studentEvents, 'id')),
            'teamEventIds'       => array_column($workspace['events'], 'id'),
            'upcoming'           => $upcoming,
            'selected'           => $selected,
        ]);
    }

    public function events(): string
    {
        $workspace = (new EventWorkspace())->forUser((int) session()->get('accountId'));
        return $this->render('pages/events', 'Events — EventsHub', 'events', [
            'workspace' => $workspace,
            'listing'   => (new EventListing())->page($workspace, $this->request->getGet()),
        ]);
    }

    public function event($eventId = null, $tab = 'details'): string
    {
        if (! is_string($eventId) || ! ctype_digit($eventId)
            || ! (new EventWorkspace())->canAccess($eventId, (int) session()->get('accountId'))) {
            return $this->notFound();
        }
        return $this->render('pages/event', 'Event Workspace — EventsHub', 'events', [
            'workspace' => (new EventWorkspace())->forUser((int) session()->get('accountId')),
            'eventId' => $eventId,
            'tab'     => is_string($tab) && in_array($tab, ['details', 'planner', 'tasks', 'reports'], true) ? $tab : 'details',
        ]);
    }

    public function eventInfo(string $eventId): string
    {
        $discovery = new EventDiscovery();
        $event = $discovery->find($eventId);
        if ($event === null) {
            return $this->notFound();
        }
        $userId = (int) session()->get('accountId');
        $ticket = session()->getFlashdata('registrationTicket');

        return $this->render('pages/event_info', $event['title'] . ' — EventsHub', 'events', [
            'publicEvent'       => $event,
            'alreadyRegistered' => $userId > 0 && $discovery->isRegistered($eventId, $userId),
            'workspaceAccess'   => (new EventWorkspace())->canAccess($eventId, $userId),
            'registrationError' => session()->getFlashdata('registrationError'),
            'ticketSent'        => ($ticket['eventId'] ?? null) === $eventId ? $ticket['sent'] : null,
        ]);
    }

    public function calendar(): string
    {
        $workspace = (new EventWorkspace())->forUser((int) session()->get('accountId'));
        return $this->render('pages/calendar', 'Calendar — EventsHub', 'calendar', [
            'workspace' => $workspace,
            'calendar'  => (new EventCalendar())->page($workspace, $this->request->getGet(), $this->today()),
        ]);
    }

    public function about(): string
    {
        return $this->render('pages/about', 'About Us — EventsHub', 'about-us');
    }

    public function account(): string
    {
        $eventId = $this->request->getGet('register');
        $destination = is_string($eventId) && ctype_digit($eventId) ? "events/{$eventId}/info" : 'home';
        return $this->render('pages/account', 'Account — EventsHub', 'account', [
            'afterSignIn' => parse_url(site_url($destination), PHP_URL_PATH),
            'verification' => (new EmailVerification())->status(),
        ]);
    }

    private function today(): DateTimeImmutable
    {
        return new DateTimeImmutable('today', new DateTimeZone(config('App')->appTimezone));
    }

    public function notFound(): string
    {
        service('response')->setStatusCode(404);
        return $this->render('pages/not_found', 'Page Not Found — EventsHub', '');
    }
}
