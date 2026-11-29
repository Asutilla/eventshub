<?php

namespace App\Controllers;

/**
 * Serves the frontend shell only. All page content, navigation and state are
 * handled client-side; no database, model or business logic is used.
 */
class Home extends BaseController
{
    public function index(): string
    {
        return view('layouts/main', [
            'title'       => 'Event Planner — AI-powered workspace',
            'activePage'  => 'home',
        ]);
    }
}
