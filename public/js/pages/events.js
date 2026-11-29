/* ==========================================================================
   Events page — listing, search, filters, sorting. Cards open a workspace.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var filters = { query: '', status: 'all', category: 'all', sort: 'date' };
  var unsubscribe = null;

  function filtered() {
    var q = filters.query.trim().toLowerCase();
    var list = store.getEvents().filter(function (e) {
      if (filters.status !== 'all' && e.status !== filters.status) return false;
      if (filters.category !== 'all' && e.category !== filters.category) return false;
      if (!q) return true;
      return [e.title, e.description, e.venue, e.category, e.status]
        .some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
    });
    if (filters.sort === 'title') list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    else if (filters.sort === 'progress') {
      list.sort(function (a, b) { return store.getProgress(b.id).overall - store.getProgress(a.id).overall; });
    } else if (filters.sort === 'budget') list.sort(function (a, b) { return (b.budgetCents || 0) - (a.budgetCents || 0); });
    return list;
  }

  function eventCard(event) {
    var progress = store.getProgress(event.id);
    var taskPercent = progress.totalTasks ? Math.round((progress.completedTasks / progress.totalTasks) * 100) : 0;
    var statusClass = event.status === 'Confirmed' || event.status === 'Completed' ? 'badge--success' :
      event.status === 'In Progress' ? 'badge--warning' : '';
    return '' +
      '<article class="card event-card card-interactive anim-item" data-event-card="' + ui.escapeHtml(event.id) + '">' +
        '<div class="event-card__top">' +
          '<div>' +
            '<span class="badge">' + ui.escapeHtml(event.category || 'Other') + '</span>' +
            '<h2 class="event-card__title">' + ui.escapeHtml(event.title) + '</h2>' +
          '</div>' +
          '<span class="badge ' + statusClass + '"><i class="status-dot' + (statusClass === 'badge--success' ? ' status-dot--success' : '') + '"></i>' + ui.escapeHtml(event.status || 'Planning') + '</span>' +
        '</div>' +
        '<p class="event-card__desc">' + ui.escapeHtml(event.description || 'No description provided.') + '</p>' +
        '<div class="event-card__meta">' +
          '<span class="event-card__meta-item">' + ui.icon('calendar') + '<span>' + ui.escapeHtml(ui.formatShortDate(event.date)) + ' · ' + ui.escapeHtml(ui.formatTime(event.startTime)) + '</span></span>' +
          '<span class="event-card__meta-item">' + ui.icon('map-pin') + '<span>' + ui.escapeHtml(event.venue || 'Venue TBA') + '</span></span>' +
          '<span class="event-card__meta-item">' + ui.icon('users') + '<span>' + Number(event.attendees || 0) + ' expected attendees</span></span>' +
          '<span class="event-card__meta-item">' + ui.icon('wallet') + '<span class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(event.budgetCents)) + '</span></span>' +
        '</div>' +
        '<div class="event-card__progress">' +
          '<div><div class="progress-track"><div class="progress-fill" style="width:' + progress.overall + '%"></div></div>' +
            '<div class="event-card__progress-row"><span>Planning progress</span><span class="tabular-nums">' + progress.overall + '%</span></div></div>' +
          '<div><div class="progress-track"><div class="progress-fill" style="width:' + taskPercent + '%"></div></div>' +
            '<div class="event-card__progress-row"><span>Task completion</span><span class="tabular-nums">' + progress.completedTasks + '/' + progress.totalTasks + '</span></div></div>' +
        '</div>' +
        '<div class="event-card__foot">' +
          '<span class="meta-text">Manage requirements, tasks and reports inside the event.</span>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-event-tab="details" data-event-id="' + ui.escapeHtml(event.id) + '">View Event ' + ui.icon('arrow-right') + '</button>' +
        '</div>' +
      '</article>';
  }

  function gridHtml() {
    var list = filtered();
    if (!list.length) {
      return '<div class="empty-state">' + ui.icon('search-x') + '<strong>No events found</strong>' +
        '<p>Try a different search term or clear the filters.</p>' +
        '<button type="button" class="btn btn--secondary btn--sm" data-action="clear-event-filters">Clear filters</button></div>';
    }
    return '<div class="events-grid">' + list.map(eventCard).join('') + '</div>';
  }

  function render() {
    var statuses = store.getStatuses();
    var categories = store.getCategories();
    return '' +
      '<div class="page-header anim-item">' +
        '<div>' +
          '<span class="eyebrow">Events</span>' +
          '<h1 class="page-title">Events</h1>' +
          '<p class="page-subtitle">Browse your events and open a workspace for planning, tasks and reports.</p>' +
        '</div>' +
        '<div class="page-header__actions">' +
          '<button type="button" class="btn btn--primary" data-open-wizard>' + ui.icon('plus') + '<span>New Event</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="toolbar anim-item">' +
        '<div class="search-field">' + ui.icon('search') +
          '<input type="search" id="eventsSearch" placeholder="Search events or venues…" value="' + ui.escapeHtml(filters.query) + '" aria-label="Search events">' +
        '</div>' +
        '<select class="select-field" id="eventsStatus" aria-label="Filter by status">' +
          '<option value="all">All statuses</option>' +
          statuses.map(function (s) { return '<option value="' + ui.escapeHtml(s) + '"' + (filters.status === s ? ' selected' : '') + '>' + ui.escapeHtml(s) + '</option>'; }).join('') +
        '</select>' +
        '<select class="select-field" id="eventsCategory" aria-label="Filter by category">' +
          '<option value="all">All categories</option>' +
          categories.map(function (c) { return '<option value="' + ui.escapeHtml(c) + '"' + (filters.category === c ? ' selected' : '') + '>' + ui.escapeHtml(c) + '</option>'; }).join('') +
        '</select>' +
        '<select class="select-field" id="eventsSort" aria-label="Sort events">' +
          '<option value="date"' + (filters.sort === 'date' ? ' selected' : '') + '>Sort: Date</option>' +
          '<option value="title"' + (filters.sort === 'title' ? ' selected' : '') + '>Sort: Title</option>' +
          '<option value="progress"' + (filters.sort === 'progress' ? ' selected' : '') + '>Sort: Progress</option>' +
          '<option value="budget"' + (filters.sort === 'budget' ? ' selected' : '') + '>Sort: Budget</option>' +
        '</select>' +
      '</div>' +

      '<div id="eventsGrid">' + gridHtml() + '</div>';
  }

  function refresh(root) {
    var grid = (root || document).querySelector('#eventsGrid');
    if (grid) {
      grid.innerHTML = gridHtml();
      if (EP.animations) EP.animations.reveal(grid);
      if (EP.ui) EP.ui.hydrateIcons(grid);
    }
  }

  function init(root) {
    if (!root) return;
    var search = root.querySelector('#eventsSearch');
    if (search) search.addEventListener('input', function () { filters.query = search.value; refresh(root); });
    [['#eventsStatus', 'status'], ['#eventsCategory', 'category'], ['#eventsSort', 'sort']].forEach(function (pair) {
      var el = root.querySelector(pair[0]);
      if (el) el.addEventListener('change', function () { filters[pair[1]] = el.value; refresh(root); });
    });
    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-action="clear-event-filters"]')) {
        filters = { query: '', status: 'all', category: 'all', sort: 'date' };
        if (search) search.value = '';
        ['#eventsStatus', '#eventsCategory', '#eventsSort'].forEach(function (id) {
          var el = root.querySelector(id);
          if (el) el.value = id === '#eventsSort' ? 'date' : 'all';
        });
        refresh(root);
      }
    });
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    unsubscribe = store.subscribe(function () { refresh(root); });
  }

  function destroy() {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  }

  function setQuery(value) {
    filters.query = String(value || '');
    var container = document.getElementById('pageContainer');
    if (container && EP.navigation && EP.navigation.current().page !== 'events') return;
    var input = document.getElementById('eventsSearch');
    if (input) input.value = filters.query;
    refresh(container);
  }

  EP.pages = EP.pages || {};
  EP.pages.events = {
    render: render,
    init: init,
    destroy: destroy,
    setQuery: setQuery,
    reset: function () { filters = { query: '', status: 'all', category: 'all', sort: 'date' }; }
  };
})(window);
