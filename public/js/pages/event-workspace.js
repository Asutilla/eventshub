/* ==========================================================================
   Individual event workspace — Details / Planner / Tasks / Reports.
   Main navigation keeps Events active; tabs are internal to the event.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var unsubscribe = null;

  var TABS = [
    { id: 'details', label: 'Details', icon: 'file-text' },
    { id: 'planner', label: 'Planner', icon: 'clipboard-list' },
    { id: 'tasks', label: 'Tasks', icon: 'list-todo' },
    { id: 'reports', label: 'Reports', icon: 'chart-no-axes-column' }
  ];

  function statusBadge(event) {
    var cls = event.status === 'Confirmed' || event.status === 'Completed' ? 'badge--success' :
      event.status === 'In Progress' ? 'badge--warning' : '';
    return '<span class="badge ' + cls + '"><i class="status-dot' + (cls === 'badge--success' ? ' status-dot--success' : '') + '"></i>' + ui.escapeHtml(event.status || 'Planning') + '</span>';
  }

  function detailsPanel(event) {
    var p = store.getProgress(event.id);
    var organizer = event.organizer || 'Not specified (demo)';
    return '' +
      '<div class="panel-grid">' +
        '<section class="card anim-item">' +
          '<span class="section-mini-title">Overview</span>' +
          '<h2 class="section-heading">' + ui.escapeHtml(event.title) + '</h2>' +
          '<p class="muted">' + ui.escapeHtml(event.description || 'No description provided.') + '</p>' +
          '<div class="info-list" style="margin-top:18px;">' +
            row('Category', event.category) + row('Date', ui.formatLongDate(event.date)) +
            row('Time', ui.formatTime(event.startTime) + ' – ' + ui.formatTime(event.endTime)) +
            row('Venue', event.venue || 'Venue TBA') +
            row('Expected attendees', Number(event.attendees || 0)) +
          '</div>' +
        '</section>' +
        '<section class="card anim-item">' +
          '<span class="section-mini-title">Planning</span>' +
          '<h2 class="section-heading">Event details</h2>' +
          '<div class="info-list">' +
            row('Status', event.status || 'Planning') +
            row('Budget', store.formatCurrency(event.budgetCents)) +
            row('Organizer', organizer) +
            row('Requirements', p.doneRequirements + ' of ' + p.totalRequirements + ' complete') +
            row('Tasks', p.completedTasks + ' of ' + p.totalTasks + ' complete') +
          '</div>' +
          '<div style="margin-top:22px;">' +
            '<div class="meta-row"><span><strong>Event progress</strong></span><span class="tabular-nums">' + p.overall + '%</span></div>' +
            '<div class="progress-track" style="margin-top:10px;"><div class="progress-fill" style="width:' + p.overall + '%"></div></div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function row(label, value) {
    return '<div class="info-list__row"><span>' + ui.escapeHtml(label) + '</span><span>' + ui.escapeHtml(value === null || value === undefined ? '—' : value) + '</span></div>';
  }

  function panelHtml(event, tab) {
    if (tab === 'planner' && EP.components.planner) return EP.components.planner.render(event);
    if (tab === 'tasks' && EP.components.tasks) return EP.components.tasks.render(event);
    if (tab === 'reports' && EP.components.reports) return EP.components.reports.render(event);
    return detailsPanel(event);
  }

  function render(route) {
    var event = store.getEvent(route.eventId);
    if (!event) {
      return '' +
        '<div class="empty-state" style="min-height:420px;">' + ui.icon('calendar-x') +
          '<strong>Event not found</strong>' +
          '<p>The event "' + ui.escapeHtml(route.eventId || '') + '" is not available in this browser. It may have been removed.</p>' +
          '<a class="btn btn--primary btn--sm" href="#events" data-route="events">Back to Events</a>' +
        '</div>';
    }
    var tab = TABS.some(function (t) { return t.id === route.tab; }) ? route.tab : 'details';
    var p = store.getProgress(event.id);

    return '' +
      '<section class="workspace-head card anim-item" aria-labelledby="workspaceTitle">' +
        '<div class="workspace-head__top">' +
          '<div>' +
            '<a href="#events" data-route="events" class="meta-text" style="display:inline-flex;align-items:center;gap:6px;">' + ui.icon('arrow-left') + ' Back to Events</a>' +
            '<h1 id="workspaceTitle">' + ui.escapeHtml(event.title) + '</h1>' +
            '<div class="workspace-head__meta">' +
              '<span>' + ui.icon('calendar') + ui.escapeHtml(ui.formatLongDate(event.date)) + '</span>' +
              '<span>' + ui.icon('clock') + ui.escapeHtml(ui.formatTime(event.startTime)) + ' – ' + ui.escapeHtml(ui.formatTime(event.endTime)) + '</span>' +
              '<span>' + ui.icon('map-pin') + ui.escapeHtml(event.venue || 'Venue TBA') + '</span>' +
              '<span>' + ui.icon('tag') + ui.escapeHtml(event.category || 'Other') + '</span>' +
            '</div>' +
          '</div>' +
          '<div>' + statusBadge(event) + '</div>' +
        '</div>' +
        '<div class="workspace-head__progress">' +
          '<div class="meta-row"><span><strong>Planning progress</strong></span><span class="tabular-nums">' + p.overall + '% · ' + p.completedTasks + '/' + p.totalTasks + ' tasks done</span></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + p.overall + '%"></div></div>' +
        '</div>' +
      '</section>' +

      '<nav class="tabs" role="tablist" aria-label="Event sections">' + TABS.map(function (t) {
        var active = t.id === tab;
        return '<button type="button" class="tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + active + '" ' +
          'data-event-tab="' + t.id + '" data-event-id="' + ui.escapeHtml(event.id) + '">' +
          ui.icon(t.icon) + '<span>' + t.label + '</span></button>';
      }).join('') + '</nav>' +

      '<div id="workspacePanel" class="workspace-panel" role="tabpanel">' + panelHtml(event, tab) + '</div>' +
      (EP.components.ai ? EP.components.ai.render(event) : '');
  }

  function wirePanel(root, event, tab, refresh) {
    if (tab === 'planner' && EP.components.planner) EP.components.planner.init(root, event);
    if (tab === 'tasks' && EP.components.tasks) EP.components.tasks.init(root, event, refresh);
    if (tab === 'reports' && EP.components.reports) EP.components.reports.init(root);
    if (EP.components.ai) EP.components.ai.init(root, event);
    if (EP.animations) EP.animations.reveal(root);
    if (EP.ui) EP.ui.hydrateIcons(root);
  }

  function init(root, route) {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    var event = store.getEvent(route.eventId);
    if (!event) return;
    var tab = TABS.some(function (t) { return t.id === route.tab; }) ? route.tab : 'details';

    function refresh() {
      var panel = root.querySelector('#workspacePanel');
      if (!panel) return;
      panel.innerHTML = panelHtml(event, tab);
      wirePanel(root, event, tab, refresh);
    }

    wirePanel(root, event, tab, refresh);
    unsubscribe = store.subscribe(function () {
      var updated = store.getEvent(event.id);
      if (!updated) return;
      event = updated;
      refresh();
    });
  }

  function destroy() {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    if (EP.components.tasks) EP.components.tasks.reset();
  }

  EP.pages = EP.pages || {};
  EP.pages.eventWorkspace = { render: render, init: init, destroy: destroy };
})(window);
