<?php

namespace App\Controllers;

/**
 * Kept as the default controller for backward compatibility.
 * The page itself is provided by Site::home().
 */
class Home extends Site
{
    public function index(): string
    {
        return $this->home();
    }
}
