/* ==========================================================================
   Events page — controls live in app/Views/pages/events.php.
   JS fills #eventsGrid from the shared store and wires the controls.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var filters = { query: '', status: 'all', category: 'all', sort: 'date' };
  var unsubscribe = null;
  var currentUser = null;

  function reset() {
    filters = { query: '', status: 'all', category: 'all', sort: 'date' };
  }

  function filtered() {
    var q = filters.query.trim().toLowerCase();
    var list = store.getListedEvents().filter(function (e) {
      var status = e.status || (e.registrationOpen ? 'Registration open' : 'Registration closed');
      if (filters.status !== 'all' && status !== filters.status) return false;
      if (filters.category !== 'all' && e.category !== filters.category) return false;
      if (!q) return true;
      return [e.title, e.description, e.venue, e.category, e.status]
        .some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
    });
    if (filters.sort === 'title') list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    else if (filters.sort === 'progress') list.sort(function (a, b) { return store.getProgress(b.id).overall - store.getProgress(a.id).overall; });
    else if (filters.sort === 'budget') list.sort(function (a, b) { return (b.budgetCents || 0) - (a.budgetCents || 0); });
    return list;
  }

  function publicCard(event) {
    return '<article class="card event-card anim-item">' +
      '<div class="event-card__top"><div><span class="badge">' + ui.escapeHtml(event.category) + '</span>' +
      '<h2 class="event-card__title">' + ui.escapeHtml(event.title) + '</h2></div>' +
      '<span class="badge">' + (event.registrationOpen ? 'Registration open' : 'Registration closed') + '</span></div>' +
      '<p class="event-card__desc">' + ui.escapeHtml(event.description || 'No description provided.') + '</p>' +
      '<div class="event-card__meta">' + ui.escapeHtml(ui.formatShortDate(event.date)) + ' · ' +
      ui.escapeHtml(ui.formatTime(event.startTime)) + ' · ' + ui.escapeHtml(event.venue) + '</div>' +
      '<div class="event-card__foot"><a class="btn btn--secondary btn--sm" href="' +
      ui.escapeHtml(EP.navigation.publicEventUrl(event.id)) + '">Details &amp; Register ' + ui.icon('arrow-right') + '</a></div></article>';
  }

  function eventCard(event) {
    if (!store.getEvent(event.id)) return publicCard(event);
    var progress = store.getProgress(event.id);
    var taskPercent = progress.totalTasks ? Math.round((progress.completedTasks / progress.totalTasks) * 100) : 0;
    var role = currentUser ? store.getEventRole(event.id, currentUser.id) : '';
    var roleBadge = role === 'organizer'
      ? '<span class="badge badge--success">Organizer</span>'
      : role === 'collaborator'
        ? '<span class="badge">Collaborating · ' + ui.escapeHtml(currentUser.name) + '</span>'
        : '';
    var statusClass = event.status === 'Confirmed' || event.status === 'Completed' ? 'badge--success' :
      event.status === 'In Progress' ? 'badge--warning' : '';
    return '' +
      '<article class="card event-card card-interactive anim-item" data-event-card="' + ui.escapeHtml(event.id) + '">' +
        '<div class="event-card__top">' +
          '<div><span class="badge">' + ui.escapeHtml(event.category || 'Other') + '</span> ' + roleBadge +
            '<h2 class="event-card__title">' + ui.escapeHtml(event.title) + '</h2></div>' +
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

  function refresh(root) {
    var grid = root && root.querySelector('#eventsGrid');
    if (grid) {
      grid.innerHTML = gridHtml();
      if (EP.animations) EP.animations.reveal(grid);
      if (EP.ui) EP.ui.hydrateIcons(grid);
    }
  }

  function fillSelect(el, values, current) {
    if (!el) return;
    while (el.options.length > 1) el.remove(1);
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      el.appendChild(option);
    });
    el.value = current;
  }

  function init(root) {
    if (!root) return;
    var search = root.querySelector('#eventsSearch');
    if (search) {
      search.value = filters.query;
      search.addEventListener('input', function () { filters.query = search.value; refresh(root); });
    }
    fillSelect(root.querySelector('#eventsStatus'), store.getStatuses().concat(['Registration open', 'Registration closed']), filters.status);
    fillSelect(root.querySelector('#eventsCategory'), store.getCategories(), filters.category);
    var sort = root.querySelector('#eventsSort');
    if (sort) sort.value = filters.sort;

    var status = root.querySelector('#eventsStatus');
    if (status) status.addEventListener('change', function () { filters.status = status.value; refresh(root); });
    var category = root.querySelector('#eventsCategory');
    if (category) category.addEventListener('change', function () { filters.category = category.value; refresh(root); });
    if (sort) sort.addEventListener('change', function () { filters.sort = sort.value; refresh(root); });

    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-action="clear-event-filters"]')) {
        reset();
        if (search) search.value = '';
        if (status) status.value = 'all';
        if (category) category.value = 'all';
        if (sort) sort.value = 'date';
        refresh(root);
      }
    });

    currentUser = EP.account && EP.account.getCurrentUserSync ? EP.account.getCurrentUserSync() : null;
    refresh(root);
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    unsubscribe = store.subscribe(function () { refresh(root); });
  }

  function destroy() {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  }

  function setQuery(value) {
    filters.query = String(value || '');
    var container = document.getElementById('pageContainer');
    var input = document.getElementById('eventsSearch');
    if (input) input.value = filters.query;
    refresh(container);
  }

  EP.pages = EP.pages || {};
  EP.pages.events = { init: init, destroy: destroy, setQuery: setQuery, reset: reset };
})(window);
