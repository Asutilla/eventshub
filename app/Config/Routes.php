<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

// The client keeps hash routing authoritative for in-app transitions, but
// every destination also has a real CodeIgniter route and page view so a
// direct visit (or refresh) is rendered by the framework.
$routes->get('/', 'Site::home');
$routes->get('home', 'Site::home');
$routes->get('events', 'Site::events');
$routes->get('events/(:segment)/(:segment)', 'Site::event/$1/$2');
$routes->get('calendar', 'Site::calendar');
$routes->get('about-us', 'Site::about');
$routes->get('account', 'Site::account');
$routes->set404Override('App\Controllers\Site::notFound');
