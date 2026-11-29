/* ==========================================================================
   Global command palette (Ctrl+K / Cmd+K) — pages, events, tasks, venues.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var overlay, input, results;
  var flat = [];
  var activeIndex = 0;
  var lastFocus = null;

  var PAGES = [
    { title: 'Home', sub: 'Welcome and upcoming schedule', route: 'home', icon: 'house' },
    { title: 'Events', sub: 'Browse and manage events', route: 'events', icon: 'layers' },
    { title: 'Calendar', sub: 'Month and week schedule', route: 'calendar', icon: 'calendar' },
    { title: 'About Us', sub: 'Mission, audience and team', route: 'about-us', icon: 'info' }
  ];

  function matches(query, fields) {
    if (!query) return true;
    return fields.some(function (f) { return String(f || '').toLowerCase().indexOf(query) >= 0; });
  }

  function build(query) {
    var q = query.trim().toLowerCase();
    var groups = [];
    flat = [];

    var pages = PAGES.filter(function (p) { return matches(q, [p.title, p.sub]); });
    if (pages.length) {
      groups.push({ label: 'Pages', items: pages.map(function (p) {
        return { kind: 'page', title: p.title, sub: p.sub, icon: p.icon, route: p.route };
      }) });
    }

    var events = store.getEvents().filter(function (e) {
      return matches(q, [e.title, e.description, e.venue, e.category, e.status]);
    });
    if (events.length) {
      groups.push({ label: 'Events', items: events.map(function (e) {
        return { kind: 'event', title: e.title, sub: ui.formatShortDate(e.date) + ' · ' + (e.venue || 'Venue TBA'), icon: 'calendar-check-2', eventId: e.id };
      }) });
    }

    var tasks = store.getAllTasks().filter(function (t) {
      return matches(q, [t.title, t.description, t.status, t.priority]);
    });
    if (tasks.length) {
      groups.push({ label: 'Tasks', items: tasks.map(function (t) {
        var ev = store.getEvent(t.eventId);
        return { kind: 'task', title: t.title, sub: (ev ? ev.title : 'Event') + ' · ' + t.status, icon: 'list-todo', eventId: t.eventId };
      }) });
    }

    var venues = [];
    store.getEvents().forEach(function (e) {
      if (e.venue && venues.indexOf(e.venue) < 0 && matches(q, [e.venue])) venues.push(e.venue);
    });
    if (venues.length) {
      groups.push({ label: 'Venues', items: venues.map(function (v) {
        return { kind: 'venue', title: v, sub: 'Filter events by venue', icon: 'map-pin', venue: v };
      }) });
    }

    return groups;
  }

  function render(query) {
    var groups = build(query);
    flat = [];
    groups.forEach(function (g) { g.items.forEach(function (i) { flat.push(i); }); });
    if (activeIndex >= flat.length) activeIndex = 0;

    if (!flat.length) {
      results.innerHTML = '<div class="search-empty">No results for "' + ui.escapeHtml(query) + '"</div>';
      return;
    }
    var html = '';
    var index = 0;
    groups.forEach(function (g) {
      html += '<div class="search-group">' + ui.escapeHtml(g.label) + '</div>';
      g.items.forEach(function (item) {
        var i = index++;
        html += '<button type="button" class="search-result' + (i === activeIndex ? ' is-active' : '') + '" data-search-index="' + i + '" role="option" aria-selected="' + (i === activeIndex) + '">' +
          '<span class="search-result__icon">' + ui.icon(item.icon) + '</span>' +
          '<span class="search-result__meta"><span class="search-result__title">' + ui.escapeHtml(item.title) + '</span>' +
          '<span class="search-result__sub">' + ui.escapeHtml(item.sub) + '</span></span>' +
          '<kbd>↵</kbd>' +
        '</button>';
      });
    });
    results.innerHTML = html;
    if (EP.ui) EP.ui.hydrateIcons(results);
  }

  function select(item) {
    if (!item) return;
    close();
    if (item.kind === 'page') EP.navigation.go(item.route);
    else if (item.kind === 'event') EP.navigation.go({ page: 'events', eventId: item.eventId, tab: 'details' });
    else if (item.kind === 'task') EP.navigation.go({ page: 'events', eventId: item.eventId, tab: 'tasks' });
    else if (item.kind === 'venue') {
      EP.navigation.go('events');
      if (EP.pages.events && EP.pages.events.setQuery) EP.pages.events.setQuery(item.venue);
    }
  }

  function open() {
    lastFocus = document.activeElement;
    activeIndex = 0;
    input.value = '';
    ui.setOverlay(overlay, true);
    render('');
    global.setTimeout(function () { input.focus(); }, 30);
  }

  function close() {
    ui.setOverlay(overlay, false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  function init() {
    overlay = document.getElementById('searchOverlay');
    if (!overlay) return;
    input = document.getElementById('searchInput');
    results = document.getElementById('searchResults');

    document.getElementById('searchTriggerBtn').addEventListener('click', open);
    document.getElementById('searchCloseBtn').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', function () { activeIndex = 0; render(input.value); });

    results.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-search-index]');
      if (btn) select(flat[Number(btn.getAttribute('data-search-index'))]);
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (overlay.hidden) open(); else close();
        return;
      }
      if (overlay.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIndex = flat.length ? (activeIndex + 1) % flat.length : 0; render(input.value); }
      if (e.key === 'ArrowUp') { e.preventDefault(); activeIndex = flat.length ? (activeIndex - 1 + flat.length) % flat.length : 0; render(input.value); }
      if (e.key === 'Enter') { e.preventDefault(); select(flat[activeIndex]); }
      if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
    });

    store.subscribe(function () { if (!overlay.hidden) render(input.value); });
  }

  EP.search = { init: init, open: open, close: close };
  init();
})(window);
