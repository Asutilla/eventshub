<?php

namespace App\Controllers;

use App\Models\UserModel;
use App\Models\EventWorkspace;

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
            'workspace'   => (new EventWorkspace())->forUser((int) session()->get('accountId')),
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
        return $this->render('pages/events', 'Events — EventsHub', 'events');
    }

    public function event($eventId = null, $tab = 'details'): string
    {
        return $this->render('pages/event', 'Event Workspace — EventsHub', 'events', [
            'eventId' => is_string($eventId) ? $eventId : '',
            'tab'     => is_string($tab) && in_array($tab, ['details', 'planner', 'tasks', 'reports'], true) ? $tab : 'details',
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
