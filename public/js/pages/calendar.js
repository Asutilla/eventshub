/* ==========================================================================
   Calendar page — month and week views driven by the shared event store.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var uiMonths = ui.monthsLong;

  var today = new Date();
  var view = 'month';
  var cursor = { year: today.getFullYear(), month: today.getMonth() };
  var selected = ui.todayISO();
  var unsubscribe = null;

  function iso(y, m, d) {
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  function eventsOn(dateISO) {
    return store.getEvents().filter(function (e) { return e.date === dateISO; });
  }

  function dayCell(dateISO, dayNumber, muted) {
    var list = eventsOn(dateISO);
    var isToday = dateISO === ui.todayISO();
    var isSelected = dateISO === selected;
    return '' +
      '<button type="button" class="calendar-day' + (muted ? ' is-muted' : '') + (isToday ? ' is-today' : '') +
        (isSelected ? ' is-selected' : '') + (list.length ? ' calendar-day--has-event' : '') + '" data-calendar-date="' + ui.escapeHtml(dateISO) + '" aria-label="' + ui.escapeHtml(ui.formatLongDate(dateISO)) + ', ' + list.length + ' events">' +
        '<span class="calendar-day__num">' + dayNumber + '</span>' +
        list.slice(0, 2).map(function (e) { return '<span class="calendar-day__tag">' + ui.escapeHtml(e.title) + '</span>'; }).join('') +
        (list.length > 2 ? '<span class="calendar-day__more">+' + (list.length - 2) + ' more</span>' : '') +
      '</button>';
  }

  function monthGrid() {
    var first = new Date(cursor.year, cursor.month, 1);
    var startOffset = first.getDay();
    var start = new Date(cursor.year, cursor.month, 1 - startOffset);
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push(dayCell(iso(d.getFullYear(), d.getMonth(), d.getDate()), d.getDate(), d.getMonth() !== cursor.month));
    }
    return '<div class="calendar-grid">' +
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (d) { return '<div class="calendar-weekday">' + d + '</div>'; }).join('') +
      cells.join('') + '</div>';
  }

  function weekGrid() {
    var base = new Date(selected + 'T00:00:00');
    if (isNaN(base.getTime())) base = new Date();
    var offset = base.getDay();
    var start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var dateISO = iso(d.getFullYear(), d.getMonth(), d.getDate());
      var list = eventsOn(dateISO);
      days.push('<div class="calendar-day' + (dateISO === ui.todayISO() ? ' is-today' : '') + (dateISO === selected ? ' is-selected' : '') + '">' +
        '<span class="calendar-day__num">' + ui.escapeHtml(ui.formatShortDate(dateISO)) + '</span>' +
        (list.length ? list.map(function (e) {
          return '<button type="button" class="calendar-day__tag" data-event-tab="details" data-event-id="' + ui.escapeHtml(e.id) + '">' + ui.escapeHtml(e.title) + '</button>';
        }).join('') : '<span class="calendar-day__more">No events</span>') +
        '</div>');
    }
    return '<div class="calendar-grid">' + days.join('') + '</div>';
  }

  function selectedPanel() {
    var list = eventsOn(selected);
    return '' +
      '<section class="card selected-date-panel anim-item">' +
        '<div class="selected-date-panel__head">' +
          '<div><span class="section-mini-title">Selected date</span><h2 class="section-heading">' + ui.escapeHtml(ui.formatLongDate(selected)) + '</h2></div>' +
          '<span class="badge">' + list.length + ' event' + (list.length === 1 ? '' : 's') + '</span>' +
        '</div>' +
        (list.length ? '<div class="selected-date-events">' + list.map(function (e) {
          return '<div class="selected-event-row">' +
            '<div><strong>' + ui.escapeHtml(e.title) + '</strong><div class="meta-text">' + ui.escapeHtml(ui.formatTime(e.startTime)) + ' · ' + ui.escapeHtml(e.venue || 'Venue TBA') + '</div></div>' +
            '<button type="button" class="btn btn--secondary btn--sm" data-event-tab="details" data-event-id="' + ui.escapeHtml(e.id) + '">Open Event ' + ui.icon('arrow-right') + '</button>' +
          '</div>';
        }).join('') + '</div>' : '<div class="empty-state">' + ui.icon('calendar') + '<strong>No events on this date</strong><p>Select another date or create a new event.</p></div>') +
      '</section>';
  }

  function render() {
    return '' +
      '<div class="page-header anim-item">' +
        '<div><span class="eyebrow">Calendar</span><h1 class="page-title">Calendar</h1>' +
          '<p class="page-subtitle">Browse events by date and open an event workspace directly from the calendar.</p></div>' +
        '<div class="page-header__actions"><button type="button" class="btn btn--primary" data-open-wizard>' + ui.icon('plus') + '<span>New Event</span></button></div>' +
      '</div>' +
      '<div class="calendar-toolbar anim-item">' +
        '<div class="calendar-title"><h2 id="calendarMonth">' + uiMonths[cursor.month] + ' ' + cursor.year + '</h2>' +
          '<span class="meta-text">Shared event schedule</span></div>' +
        '<div class="calendar-controls">' +
          '<button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="prev" aria-label="Previous month">' + ui.icon('chevron-left') + '</button>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="today">Today</button>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="next" aria-label="Next month">' + ui.icon('chevron-right') + '</button>' +
          '<select class="select-field" id="calendarView" aria-label="Calendar view">' +
            '<option value="month"' + (view === 'month' ? ' selected' : '') + '>Month view</option>' +
            '<option value="week"' + (view === 'week' ? ' selected' : '') + '>Week view</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div id="calendarBody">' + (view === 'month' ? monthGrid() : weekGrid()) + '</div>' +
      '<div id="calendarSelected">' + selectedPanel() + '</div>';
  }

  function refresh(root) {
    var body = root && root.querySelector('#calendarBody');
    var panel = root && root.querySelector('#calendarSelected');
    var heading = root && root.querySelector('#calendarMonth');
    if (body) body.innerHTML = view === 'month' ? monthGrid() : weekGrid();
    if (panel) panel.innerHTML = selectedPanel();
    if (heading) heading.textContent = uiMonths[cursor.month] + ' ' + cursor.year;
    if (EP.ui) EP.ui.hydrateIcons(root);
    if (EP.animations) EP.animations.reveal(root);
  }

  function init(root) {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    if (!root) return;
    var select = root.querySelector('#calendarView');
    if (select) select.addEventListener('change', function () { view = select.value; refresh(root); });

    root.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-calendar-nav]');
      if (nav) {
        var action = nav.getAttribute('data-calendar-nav');
        if (action === 'prev') { cursor.month--; if (cursor.month < 0) { cursor.month = 11; cursor.year--; } }
        if (action === 'next') { cursor.month++; if (cursor.month > 11) { cursor.month = 0; cursor.year++; } }
        if (action === 'today') {
          var t = new Date();
          cursor = { year: t.getFullYear(), month: t.getMonth() };
          selected = ui.todayISO();
        }
        refresh(root);
        return;
      }
      var date = e.target.closest('[data-calendar-date]');
      if (date) {
        selected = date.getAttribute('data-calendar-date');
        var p = selected.split('-');
        cursor = { year: parseInt(p[0], 10), month: parseInt(p[1], 10) - 1 };
        refresh(root);
      }
    });

    unsubscribe = store.subscribe(function () { refresh(root); });
  }

  function destroy() {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  }

  EP.pages = EP.pages || {};
  EP.pages.calendar = { render: render, init: init, destroy: destroy };
})(window);
