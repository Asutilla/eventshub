/* ==========================================================================
   Bootstrap: clone the CI4-rendered page view, hydrate dynamic regions,
   then wire shared interactions. Page markup is never rebuilt in JS.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var currentPage = null;

  function destroyActive() {
    if (!currentPage) return;
    if (currentPage === 'events' && EP.pages.events) {
      EP.pages.events.destroy();
      EP.pages.events.reset();
    }
    if (currentPage === 'calendar' && EP.pages.calendar) EP.pages.calendar.destroy();
    if (currentPage === 'workspace' && EP.pages.eventWorkspace) EP.pages.eventWorkspace.destroy();
    currentPage = null;
  }

  function freshContainer(previous, route) {
    var container = document.createElement('div');
    container.id = 'pageContainer';
    container.className = previous.className;
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('data-page', route.page);
    container.setAttribute('data-event-id', route.eventId || '');
    container.setAttribute('data-tab', route.tab || 'details');
    previous.replaceWith(container);
    return container;
  }

  function renderRoute(route) {
    destroyActive();
    var previous = document.getElementById('pageContainer');
    if (!previous) return;

    var isWorkspace = route.page === 'events' && !!route.eventId;
    var viewKey = isWorkspace ? 'event' : (route.page === 'about-us' ? 'about' : route.page);
    var container = freshContainer(previous, route);
    var template = document.getElementById('view-' + viewKey);
    if (template) container.appendChild(template.content.cloneNode(true));

    if (isWorkspace) {
      currentPage = 'workspace';
      EP.pages.eventWorkspace.init(container, route);
    } else if (route.page === 'events') {
      currentPage = 'events';
      EP.pages.events.init(container);
    } else if (route.page === 'calendar') {
      currentPage = 'calendar';
      EP.pages.calendar.init(container);
    } else if (route.page === 'about-us') {
      currentPage = 'about';
      EP.pages.about.init(container);
    } else if (route.page === 'account') {
      currentPage = 'account';
      EP.pages.account.init(container);
    } else {
      currentPage = 'home';
      EP.pages.home.init(container);
    }
  }

  function bindGlobalEvents() {
    var themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () { EP.theme.toggle(); });

    var avatar = document.getElementById('avatarBtn');
    if (avatar) avatar.addEventListener('click', function () { EP.navigation.go('account'); });
    if (avatar && EP.account) EP.account.getCurrentUser().then(function (user) {
      if (!user) return;
      avatar.textContent = user.name.trim().split(/\s+/).map(function (part) { return part.charAt(0); }).slice(0, 2).join('').toUpperCase();
      avatar.setAttribute('aria-label', 'Account: ' + user.name);
      avatar.title = user.name;
    });

    document.addEventListener('click', function (e) {
      // Buttons that behave like navigation links (hero CTAs, footer, internal links).
      var routeBtn = e.target.closest('button[data-route]');
      if (routeBtn) {
        e.preventDefault();
        EP.navigation.go(routeBtn.getAttribute('data-route'));
        return;
      }
      // Clicking anywhere on an event card opens its workspace.
      var card = e.target.closest('[data-event-card]');
      if (card && !e.target.closest('button, a, input, select')) {
        EP.navigation.go({ page: 'events', eventId: card.getAttribute('data-event-card'), tab: 'details' });
      }
    });

    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('reduced-motion');
    }
  }

  function boot() {
    if (!EP.pages || !EP.navigation || !EP.store) return;
    bindGlobalEvents();
    EP.navigation.init(renderRoute);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
