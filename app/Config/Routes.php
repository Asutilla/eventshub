<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

// The client keeps hash routing authoritative for in-app transitions, but
// every destination also has a real CodeIgniter route and page view so a
// direct visit (or refresh) is rendered by the framework.
$routes->get('/', 'Site::home');
$routes->get('home', 'Site::home');
$routes->get('events', 'Site::events');
$routes->get('events/(:num)/info', 'Site::eventInfo/$1');
$routes->post('events/(:num)/register', 'Events::attend/$1', ['filter' => 'csrf']);
$routes->get('events/(:segment)/(:segment)', 'Site::event/$1/$2');
$routes->get('calendar', 'Site::calendar');
$routes->get('workspace', 'Events::state');
$routes->get('workspace/token', 'Events::token');
$routes->post('workspace/create', 'Events::create', ['filter' => 'csrf']);
$routes->post('workspace/(:num)/(:segment)', 'Events::change/$1/$2', ['filter' => 'csrf']);
$routes->get('about-us', 'Site::about');
$routes->get('account', 'Site::account');
$routes->group('account', ['filter' => 'csrf'], static function (RouteCollection $routes): void {
    $routes->post('signup', 'Account::signup');
    $routes->post('login', 'Account::login');
    $routes->post('profile', 'Account::profile');
    $routes->post('password', 'Account::password');
    $routes->post('logout', 'Account::logout');
});
$routes->set404Override('App\Controllers\Site::notFound');
