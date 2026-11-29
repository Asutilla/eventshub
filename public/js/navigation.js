/* ==========================================================================
   Hash router + real CodeIgniter paths + shared animated navigation indicator.
   Routes: #home | #events | #events/{id}/{tab} | #calendar | #about-us
   The hash stays authoritative; the URL also carries the CI4 route path.
   ========================================================================== */

(function (global) {
  'use strict';

  var MAIN = ['home', 'events', 'calendar', 'about-us', 'account'];
  var TABS = ['details', 'planner', 'tasks', 'reports'];
  var LEGACY = {
    overview: 'home', planner: 'home', tasks: 'home',
    'ai-assistant': 'home', reports: 'home'
  };

  var current = { page: 'home' };
  var renderCallback = null;
  var token = 0;

  function baseUrl() {
    var value = global.EP && global.EP.baseUrl ? String(global.EP.baseUrl) : '/';
    return value.endsWith('/') ? value : value + '/';
  }

  function basePath() {
    return baseUrl().replace(/\/$/, '');
  }

  function absolute(url) {
    try { return new URL(url, global.location.href).href; }
    catch (err) { return url; }
  }

  function parse(rawHash) {
    var raw = String(rawHash || '').replace(/^#\/?/, '').trim().toLowerCase();
    var parts = raw.split('/').filter(Boolean);
    var head = parts[0] || 'home';

    if (MAIN.indexOf(head) >= 0) {
      if (head === 'account' && parts[1] === 'register' && /^\d+$/.test(parts[2] || '')) {
        return { page: 'account', registrationEventId: parts[2] };
      }
      if (head === 'events' && parts.length >= 2) {
        return {
          page: 'events',
          eventId: decodeURIComponent(parts[1]),
          tab: parts.length >= 3 && TABS.indexOf(parts[2]) >= 0 ? parts[2] : 'details'
        };
      }
      return { page: head };
    }
    if (Object.prototype.hasOwnProperty.call(LEGACY, head)) return { page: LEGACY[head], legacy: head };
    return { page: 'home', invalid: true };
  }

  function parsePath() {
    var prefix = basePath();
    var relative = global.location.pathname || '';
    if (prefix && relative.indexOf(prefix) === 0) relative = relative.slice(prefix.length);
    var parts = relative.split('/').filter(Boolean);
    if (parts[0] === 'index.php') parts.shift();
    if (!parts.length) return { page: 'home' };
    if (parts[0] === 'events' && parts.length >= 2) {
      var tab = parts.length >= 3 && TABS.indexOf(parts[2].toLowerCase()) >= 0 ? parts[2].toLowerCase() : 'details';
      return { page: 'events', eventId: decodeURIComponent(parts[1]), tab: tab };
    }
    if (MAIN.indexOf(parts[0].toLowerCase()) >= 0) return { page: parts[0].toLowerCase() };
    return { page: 'home', invalid: true };
  }

  function toHash(route) {
    if (typeof route === 'string') route = parse(route);
    if (route.page === 'events' && route.eventId && route.tab) {
      return '#events/' + encodeURIComponent(route.eventId) + '/' + route.tab;
    }
    if (route.page === 'account' && route.registrationEventId) return '#account/register/' + route.registrationEventId;
    return '#' + (MAIN.indexOf(route.page) >= 0 ? route.page : 'home');
  }

  function urlFor(route) {
    if (route.page === 'events' && !route.eventId) return global.EP.eventsUrl;
    var path = '';
    if (route.page === 'events') {
      path = (route.eventId && route.tab)
        ? 'events/' + encodeURIComponent(route.eventId) + '/' + route.tab
        : 'events';
    } else if (route.page !== 'home') {
      path = route.page;
    }
    return baseUrl() + path + toHash(route);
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
      if (global.innerWidth <= 980 && global.innerWidth > 760 && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({ behavior: global.EP.animations.reduced() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    } else if (!active) {
      var indicator = document.getElementById('navPillIndicator');
      if (indicator) indicator.style.opacity = '0';
    }
  }

  async function go(target, options) {
    if (typeof renderCallback !== 'function') return;
    var opts = options || {};
    var route = typeof target === 'string' ? parse(target) : target;
    if (!route || MAIN.indexOf(route.page) < 0) route = { page: 'home', invalid: true };
    var desiredUrl = urlFor(route);
    if (document.body.hasAttribute('data-events-list') || (route.page === 'events' && !route.eventId)) {
      if (opts.updateHash === false) global.location.replace(desiredUrl);
      else global.location.assign(desiredUrl);
      return;
    }

    var desiredAbsolute = absolute(desiredUrl);
    if (route.legacy || route.invalid) {
      if (global.location.href !== desiredAbsolute) global.history.replaceState({ route: desiredAbsolute }, '', desiredAbsolute);
    } else if (opts.updateHash !== false && global.location.href !== desiredAbsolute) {
      global.history.pushState({ route: desiredAbsolute }, '', desiredAbsolute);
    }

    var same = route.page === current.page && route.eventId === current.eventId && route.tab === current.tab &&
      route.registrationEventId === current.registrationEventId && !current.publicEvent && !opts.force;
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

    if (document.body.hasAttribute('data-events-list')) {
      current = { page: 'events' };
      setActive(current);
      global.EP.ui.hydrateIcons();
      // Old bookmarks can carry a client-side destination after /events.
      function followLegacyHash() {
        if (!global.location.hash) return;
        var route = parse(global.location.hash);
        if (route.invalid) return;
        if (route.page === 'events' && !route.eventId) {
          global.history.replaceState(null, '', global.location.pathname + global.location.search);
        } else {
          global.location.replace(urlFor(route));
        }
      }
      followLegacyHash();
      global.addEventListener('hashchange', followLegacyHash);
      return;
    }

    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-route]');
      if (link && link.tagName === 'A') {
        if (link.getAttribute('data-route') === 'events') return;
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

    function onHistory() {
      if (isPublicEventPage()) {
        if (!current.publicEvent) global.location.reload();
        return;
      }
      go(global.location.hash || parsePath(), { updateHash: false });
    }
    global.addEventListener('hashchange', onHistory);
    global.addEventListener('popstate', onHistory);

    // Public details use a server-rendered page and a normal registration form.
    if (isPublicEventPage()) {
      current = { page: 'events', publicEvent: true };
      setActive(current);
      return;
    }

    var initial = global.location.hash ? parse(global.location.hash) : parsePath();
    if (initial.page === 'events' && !initial.eventId) {
      global.location.replace(urlFor(initial));
      return;
    }
    // An unknown server path already rendered the CodeIgniter 404 view.
    // Leave it visible instead of silently replacing it with Home.
    if (initial.invalid && !global.location.hash) {
      current = { page: '' };
      document.querySelectorAll('.nav-link').forEach(function (link) {
        link.classList.remove('is-active');
        link.setAttribute('aria-selected', 'false');
        link.removeAttribute('aria-current');
      });
      return;
    }
    var initialUrl = absolute(urlFor(initial));
    if (!global.location.hash || initial.legacy || initial.invalid || global.location.href !== initialUrl) {
      global.history.replaceState({ route: initialUrl }, '', initialUrl);
    }
    go(initial, { updateHash: false, initial: true, force: true });
  }

  function isPublicEventPage() {
    var relative = global.location.pathname.slice(basePath().length);
    return /^\/(?:index\.php\/)?events\/\d+\/info\/?$/.test(relative);
  }

  function publicEventUrl(id) {
    return baseUrl() + 'events/' + encodeURIComponent(id) + '/info';
  }

  global.EP = global.EP || {};
  global.EP.navigation = {
    init: init,
    go: go,
    parse: parse,
    parsePath: parsePath,
    toHash: toHash,
    urlFor: urlFor,
    publicEventUrl: publicEventUrl,
    current: function () { return Object.assign({}, current); },
    mainRoutes: MAIN.slice(),
    tabs: TABS.slice()
  };
})(window);
