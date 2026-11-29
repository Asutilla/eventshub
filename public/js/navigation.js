/* ==========================================================================
   Hash router + shared animated navigation indicator.
   Routes: #home | #events | #events/{id}/{tab} | #calendar | #about-us
   ========================================================================== */

(function (global) {
  'use strict';

  var MAIN = ['home', 'events', 'calendar', 'about-us'];
  var TABS = ['details', 'planner', 'tasks', 'reports'];
  var LEGACY = {
    overview: 'home', planner: 'home', tasks: 'home',
    'ai-assistant': 'home', reports: 'home'
  };

  var current = { page: 'home' };
  var renderCallback = null;
  var token = 0;

  function parse(rawHash) {
    var raw = String(rawHash || '').replace(/^#\/?/, '').trim().toLowerCase();
    var parts = raw.split('/').filter(Boolean);
    var head = parts[0] || 'home';

    if (MAIN.indexOf(head) >= 0) {
      if (head === 'events' && parts.length >= 3 && TABS.indexOf(parts[2]) >= 0) {
        return { page: 'events', eventId: decodeURIComponent(parts[1]), tab: parts[2] };
      }
      return { page: head };
    }
    if (Object.prototype.hasOwnProperty.call(LEGACY, head)) return { page: LEGACY[head], legacy: head };
    return { page: 'home', invalid: true };
  }

  function toHash(route) {
    if (typeof route === 'string') route = parse(route);
    if (route.page === 'events' && route.eventId && route.tab) {
      return '#events/' + encodeURIComponent(route.eventId) + '/' + route.tab;
    }
    return '#' + (MAIN.indexOf(route.page) >= 0 ? route.page : 'home');
  }

  function setActive(route) {
    document.querySelectorAll('.nav-link').forEach(function (link) {
      var isActive = link.getAttribute('data-route') === route.page;
      link.classList.toggle('is-active', isActive);
      link.setAttribute('aria-selected', String(isActive));
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelectorAll('.app-footer__links a[data-route]').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-route') === route.page);
    });
    var active = document.querySelector('.nav-link.is-active');
    if (active && global.EP && global.EP.animations) {
      global.EP.animations.moveNavPill(active, { instant: current === null });
      if (global.innerWidth <= 980 && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({ behavior: global.EP.animations.reduced() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }

  async function go(target, options) {
    if (typeof renderCallback !== 'function') return;
    var opts = options || {};
    var route = parse(typeof target === 'string' ? target : toHash(target));
    var desiredHash = toHash(route);

    if (route.legacy || route.invalid) {
      if (global.location.hash !== desiredHash) {
        global.history.replaceState({ route: desiredHash }, '', desiredHash);
      }
    } else if (opts.updateHash !== false && global.location.hash !== desiredHash) {
      global.history.pushState({ route: desiredHash }, '', desiredHash);
    }

    var same = route.page === current.page && route.eventId === current.eventId && route.tab === current.tab && !opts.force;
    if (same) return;

    var myToken = ++token;
    var container = document.getElementById('pageContainer');
    setActive(route);
    current = route;

    if (container && !opts.initial) {
      await global.EP.animations.animatePageExit(container);
      if (myToken !== token) return;
    }

    renderCallback(route);
    var rendered = document.getElementById('pageContainer') || container;
    if (global.EP && global.EP.ui) global.EP.ui.hydrateIcons(rendered);
    if (global.EP && global.EP.animations) {
      global.EP.animations.animatePageEntrance(rendered);
      global.EP.animations.reveal(rendered);
      global.EP.animations.refreshNavPill(true);
    }
  }

  function init(onRender) {
    renderCallback = onRender;

    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-route]');
      if (link && link.tagName === 'A') {
        event.preventDefault();
        go(link.getAttribute('data-route'));
        return;
      }
      var jump = event.target.closest('[data-jump-route]');
      if (jump) {
        event.preventDefault();
        go(jump.getAttribute('data-jump-route'));
        return;
      }
      var eventLink = event.target.closest('[data-event-tab]');
      if (eventLink) {
        event.preventDefault();
        go({
          page: 'events',
          eventId: eventLink.getAttribute('data-event-id'),
          tab: eventLink.getAttribute('data-event-tab')
        });
      }
    });

    var brand = document.querySelector('[data-nav-brand]');
    if (brand) brand.addEventListener('click', function (e) { e.preventDefault(); go('home'); });

    global.addEventListener('hashchange', function () {
      go(global.location.hash, { updateHash: false });
    });
    global.addEventListener('popstate', function () {
      go(global.location.hash, { updateHash: false });
    });

    var initial = parse(global.location.hash);
    if (!global.location.hash || initial.legacy || initial.invalid) {
      global.history.replaceState({ route: toHash(initial) }, '', toHash(initial));
    }
    go(initial, { updateHash: false, initial: true, force: true });
  }

  global.EP = global.EP || {};
  global.EP.navigation = {
    init: init,
    go: go,
    parse: parse,
    toHash: toHash,
    current: function () { return Object.assign({}, current); },
    mainRoutes: MAIN.slice(),
    tabs: TABS.slice()
  };
})(window);
