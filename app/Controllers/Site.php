<?php

namespace App\Controllers;

/**
 * Serves the frontend pages. These methods only select views: all event data,
 * state, navigation and interaction stay in the browser (no database/models).
 */
class Site extends BaseController
{
    private function render(string $view, string $title, string $activePage, array $extra = []): string
    {
        return view('layouts/main', array_merge([
            'title'       => $title,
            'activePage'  => $activePage,
            'contentView' => $view,
            'eventId'     => '',
            'tab'         => 'details',
        ], $extra));
    }

    public function home(): string
    {
        return $this->render('pages/home', 'Event Planner — AI-powered workspace', 'home');
    }

    public function events(): string
    {
        return $this->render('pages/events', 'Events — Event Planner', 'events');
    }

    public function event($eventId = null, $tab = 'details'): string
    {
        return $this->render('pages/event', 'Event Workspace — Event Planner', 'events', [
            'eventId' => is_string($eventId) ? $eventId : '',
            'tab'     => is_string($tab) && in_array($tab, ['details', 'planner', 'tasks', 'reports'], true) ? $tab : 'details',
        ]);
    }

    public function calendar(): string
    {
        return $this->render('pages/calendar', 'Calendar — Event Planner', 'calendar');
    }

    public function about(): string
    {
        return $this->render('pages/about', 'About Us — Event Planner', 'about-us');
    }

    public function notFound(): string
    {
        service('response')->setStatusCode(404);
        return $this->render('pages/not_found', 'Page Not Found — Event Planner', '');
    }
}
