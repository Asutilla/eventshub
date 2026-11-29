<?php

namespace App\Controllers;

use App\Models\UserModel;
use App\Models\EventWorkspace;
use App\Models\EventDiscovery;
use App\Models\EventListing;

/**
 * Serve the initial workspace for direct visits and client-side navigation.
 */
class Site extends BaseController
{
    private function render(string $view, string $title, string $activePage, array $extra = []): string
    {
        $this->response->noCache();
        return view('layouts/main', array_merge([
            'currentUser' => (new UserModel())->sessionProfile(),
            'workspace'   => $extra['workspace'] ?? (new EventWorkspace())->forUser((int) session()->get('accountId')),
            'title'       => $title,
            'activePage'  => $activePage,
            'contentView' => $view,
            'eventId'     => '',
            'tab'         => 'details',
        ], $extra));
    }

    public function home(): string
    {
        return $this->render('pages/home', 'EventsHub — Event planning workspace', 'home');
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
            'eventId' => is_string($eventId) ? $eventId : '',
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

        return $this->render('pages/event_info', $event['title'] . ' — EventsHub', 'events', [
            'publicEvent'       => $event,
            'alreadyRegistered' => $userId > 0 && $discovery->isRegistered($eventId, $userId),
            'workspaceAccess'   => (new EventWorkspace())->canAccess($eventId, $userId),
            'registrationError' => session()->getFlashdata('registrationError'),
        ]);
    }

    public function calendar(): string
    {
        return $this->render('pages/calendar', 'Calendar — EventsHub', 'calendar');
    }

    public function about(): string
    {
        return $this->render('pages/about', 'About Us — EventsHub', 'about-us');
    }

    public function account(): string
    {
        return $this->render('pages/account', 'Account — EventsHub', 'account');
    }

    public function notFound(): string
    {
        service('response')->setStatusCode(404);
        return $this->render('pages/not_found', 'Page Not Found — EventsHub', '');
    }
}
