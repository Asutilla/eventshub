/* ==========================================================================
   Bootstrap: route → page module, shared interactions, keyboard shortcuts.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var container = null;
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

  function renderRoute(route) {
    destroyActive();
    var previous = document.getElementById('pageContainer');
    if (!previous) return;
    // A fresh container drops listeners bound by the previous page module.
    container = document.createElement('div');
    container.id = 'pageContainer';
    container.className = previous.className;
    container.setAttribute('aria-live', 'polite');
    previous.replaceWith(container);

    if (route.page === 'events' && route.eventId) {
      currentPage = 'workspace';
      container.innerHTML = EP.pages.eventWorkspace.render(route);
      EP.pages.eventWorkspace.init(container, route);
      return;
    }
    if (route.page === 'events') {
      currentPage = 'events';
      container.innerHTML = EP.pages.events.render();
      EP.pages.events.init(container);
    } else if (route.page === 'calendar') {
      currentPage = 'calendar';
      container.innerHTML = EP.pages.calendar.render();
      EP.pages.calendar.init(container);
    } else if (route.page === 'about-us') {
      currentPage = 'about';
      container.innerHTML = EP.pages.about.render();
      EP.pages.about.init(container);
    } else {
      currentPage = 'home';
      container.innerHTML = EP.pages.home.render();
      EP.pages.home.init(container);
    }
  }

  function bindGlobalEvents() {
    var themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () { EP.theme.toggle(); });

    var avatar = document.getElementById('avatarBtn');
    if (avatar) avatar.addEventListener('click', function () {
      EP.ui.toast('Demo profile only — no authentication is implemented.');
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

    // Add a reduced-motion class that CSS and modules can consult.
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
