/* ==========================================================================
   Upcoming event schedule — horizontal milestone timeline.
   Reused from the original Overview concept; no image cards, no gallery.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var selectedId = null;

  function orderedEvents() {
    return store.getUpcomingEvents();
  }

  function summaryHtml(event) {
    if (!event) return '<span>No event selected</span><span>—</span>';
    if (!store.getEvent(event.id)) {
      return '<span>Selected: <strong>' + ui.escapeHtml(event.title) + '</strong></span>' +
        '<a href="' + ui.escapeHtml(EP.navigation.publicEventUrl(event.id)) + '">Details &amp; Register</a>';
    }
    return '<span>Selected: <strong>' + ui.escapeHtml(event.title) + '</strong> · ' + ui.escapeHtml(event.status || 'Planning') + '</span>' +
      '<span class="tabular-nums">Budget ' + ui.escapeHtml(store.formatCurrency(event.budgetCents)) + '</span>';
  }

  function itemHtml(event, index) {
    var selected = event.id === selectedId;
    return '' +
      '<div class="timeline-item' + (selected ? ' is-selected' : '') + '" data-timeline-id="' + ui.escapeHtml(event.id) + '">' +
        '<div class="timeline-item__top">' +
          '<button type="button" class="timeline-dot" data-milestone="' + ui.escapeHtml(event.id) + '" aria-label="Select milestone ' + (index + 1) + '" aria-pressed="' + selected + '"></button>' +
          '<span class="timeline-item__date">' + ui.escapeHtml(ui.formatShortDate(event.date)) + '</span>' +
        '</div>' +
        '<button type="button" class="timeline-event" data-milestone="' + ui.escapeHtml(event.id) + '">' +
          '<span class="timeline-event__time">' + ui.escapeHtml(ui.formatTime(event.startTime)) + '</span>' +
          '<span class="timeline-event__title">' + ui.escapeHtml(event.title) + '</span>' +
          '<span class="timeline-event__foot">' +
            '<span>' + ui.icon('map-pin') + ui.escapeHtml(event.venue || 'Venue TBA') + '</span>' +
             (store.getEvent(event.id) ? '<span class="tabular-nums">' + ui.icon('users') + Number(event.attendees || 0) + '</span>' : '') +
          '</span>' +
        '</button>' +
      '</div>';
  }

  function render() {
    var events = orderedEvents();
    if (!events.length) {
      selectedId = null;
      return '' +
        '<section class="card timeline-card anim-item" aria-labelledby="scheduleHeading">' +
          '<div class="card__header">' +
            '<div class="card__title-group">' +
              '<span class="eyebrow">Schedule</span>' +
              '<h2 class="section-heading" id="scheduleHeading">Upcoming event schedule</h2>' +
              '<p class="card__subtitle">Select a milestone to inspect its details.</p>' +
            '</div>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-jump-route="calendar">' + ui.icon('calendar') + '<span>Calendar</span></button>' +
          '</div>' +
          '<div class="empty-state">' + ui.icon('calendar-x') + '<strong>No upcoming events yet</strong>' +
            '<p>Create an event and it will appear here automatically.</p>' +
            '<button type="button" class="btn btn--primary btn--sm" data-open-wizard>Create an Event</button>' +
          '</div>' +
        '</section>';
    }

    if (!selectedId || !events.some(function (e) { return e.id === selectedId; })) selectedId = events[0].id;
    var selected = events.find(function (event) { return event.id === selectedId; });

    return '' +
      '<section class="card timeline-card anim-item" aria-labelledby="scheduleHeading">' +
        '<div class="card__header">' +
          '<div class="card__title-group">' +
            '<span class="eyebrow">Schedule</span>' +
            '<h2 class="section-heading" id="scheduleHeading">Upcoming event schedule</h2>' +
            '<p class="card__subtitle">Select a milestone to inspect its details.</p>' +
          '</div>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-jump-route="calendar">' + ui.icon('calendar') + '<span>Calendar</span></button>' +
        '</div>' +
        '<div class="timeline-viewport" tabindex="0" aria-label="Upcoming events, scroll horizontally for more">' +
          '<div class="timeline-track">' + events.map(itemHtml).join('') + '</div>' +
        '</div>' +
        '<div class="timeline-summary" id="timelineSummaryBar">' + summaryHtml(selected) + '</div>' +
      '</section>';
  }

  function select(id, root) {
    var scope = root || document;
    var event = orderedEvents().find(function (item) { return item.id === id; });
    if (!event) return;
    selectedId = id;
    scope.querySelectorAll('.timeline-item').forEach(function (node) {
      var isSelected = node.getAttribute('data-timeline-id') === id;
      node.classList.toggle('is-selected', isSelected);
      var dot = node.querySelector('.timeline-dot');
      if (dot) dot.setAttribute('aria-pressed', String(isSelected));
    });
    var bar = scope.querySelector('#timelineSummaryBar');
    if (bar) bar.innerHTML = summaryHtml(event);
    if (EP.animations) EP.animations.pulse(scope.querySelector('.timeline-item.is-selected .timeline-dot'));
  }

  function init(root) {
    if (!root) return;
    root.addEventListener('click', function (event) {
      var target = event.target.closest('[data-milestone]');
      if (target && root.contains(target)) select(target.getAttribute('data-milestone'), root);
    });
  }

  EP.components = EP.components || {};
  EP.components.schedule = { render: render, init: init, select: select };
})(window);
