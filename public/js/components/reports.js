/* ==========================================================================
   Reports tab — every figure is calculated from the selected event's data.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;

  function calculate(event) {
    var p = store.getProgress(event.id);
    var allocated = store.getBudgetSummary(event.id).allocatedCents;
    var budget = Number(event.budgetCents) || 0;
    return {
      totalTasks: p.totalTasks,
      completedTasks: p.completedTasks,
      todoTasks: p.todoTasks,
      completion: p.totalTasks ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0,
      preparation: p.overall,
      requirements: p.totalRequirements,
      doneRequirements: p.doneRequirements,
      budget: budget,
      allocated: allocated,
      remaining: budget - allocated,
      attendees: event.attendees ?? 'Not specified'
    };
  }

  function statCard(label, value, extraClass) {
    return '<div class="card stat-card anim-item"><span class="stat-card__label">' + ui.escapeHtml(label) + '</span>' +
      '<span class="stat-card__value tabular-nums"' + (extraClass ? ' ' + extraClass : '') + '>' + ui.escapeHtml(value) + '</span></div>';
  }

  function donut(percent) {
    var circumference = 2 * Math.PI * 52;
    var offset = circumference * (1 - Math.min(100, Math.max(0, percent)) / 100);
    return '' +
      '<div class="donut-wrap">' +
        '<svg class="donut" viewBox="0 0 130 130" role="img" aria-label="Task completion ' + percent + '%">' +
          '<circle class="donut__track" cx="65" cy="65" r="52"></circle>' +
          '<circle class="donut__value" cx="65" cy="65" r="52" stroke-dasharray="' + circumference.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '"></circle>' +
          '<text x="65" y="70" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">' + percent + '%</text>' +
        '</svg>' +
        '<div class="donut-legend">' +
          '<span><i></i>Completed tasks</span>' +
          '<span><i style="background:var(--border-strong)"></i>Remaining tasks</span>' +
        '</div>' +
      '</div>';
  }

  function bars(r) {
    var rows = [
      { label: 'Todo', value: r.todoTasks, color: true },
      { label: 'Completed', value: r.completedTasks, color: true },
      { label: 'Reqs done', value: r.doneRequirements, color: false }
    ];
    var max = Math.max.apply(null, rows.map(function (x) { return x.value; }).concat([1]));
    return '<div class="bar-chart" aria-label="Task and requirement counts">' + rows.map(function (x) {
      var height = Math.max(3, Math.round((x.value / max) * 130));
      return '<div class="bar-col"><div class="bar-col__bar' + (x.color ? '' : ' is-muted') + '" style="height:' + height + 'px"></div>' +
        '<span class="bar-col__label">' + ui.escapeHtml(x.label) + '</span><span class="bar-col__label tabular-nums">' + x.value + '</span></div>';
    }).join('') + '</div>';
  }

  function barRow(label, value, max, suffix) {
    var pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
    return '<div class="report-bar"><div class="report-bar__top"><span>' + ui.escapeHtml(label) + '</span><span class="tabular-nums">' + ui.escapeHtml(value + (suffix || '')) + '</span></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div></div>';
  }

  function render(event) {
    var r = calculate(event);
    var organizer = store.isEventOrganizer(event.id, EP.account.getCurrentUserSync()?.id);
    var exportUrl = EP.urls.events + '/' + encodeURIComponent(event.id) + '/report.docx';
    return '' +
      '<div class="workspace-panel">' +
        (organizer ? '<div class="toolbar"><a class="btn btn--secondary" href="' +
          ui.escapeHtml(exportUrl) + '">' + ui.icon('download') + '<span>Download Word report (.docx)</span></a></div>' : '') +
        '<div class="stat-strip">' +
          statCard('Total tasks', r.totalTasks) +
          statCard('Todo', r.todoTasks) +
          statCard('Completed', r.completedTasks) +
        '</div>' +

        '<div class="chart-grid">' +
          '<section class="card anim-item">' +
            '<span class="section-mini-title">Overview</span>' +
            '<h2 class="section-heading">Task completion</h2>' +
            donut(r.completion) +
            '<p class="card__subtitle">Calculated from ' + r.totalTasks + ' tasks linked to this event.</p>' +
          '</section>' +
          '<section class="card anim-item">' +
            '<span class="section-mini-title">Breakdown</span>' +
            '<h2 class="section-heading">Progress by area</h2>' +
            '<div class="report-bars">' +
              barRow('Event preparation', r.preparation, 100, '%') +
              barRow('Requirements completed', r.doneRequirements, r.requirements || 1, '/' + r.requirements) +
              barRow('Task completion', r.completion, 100, '%') +
            '</div>' +
          '</section>' +
        '</div>' +

        '<div class="chart-grid" style="margin-top:18px;">' +
          '<section class="card anim-item">' +
            '<span class="section-mini-title">Distribution</span>' +
            '<h2 class="section-heading">Tasks by status</h2>' +
            bars(r) +
          '</section>' +
          '<section class="card anim-item">' +
            '<span class="section-mini-title">Budget &amp; attendance</span>' +
            '<h2 class="section-heading">Event summary</h2>' +
            '<div class="budget-summary">' +
              '<div class="budget-summary__item"><span>Total budget</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(r.budget)) + '</strong></div>' +
              '<div class="budget-summary__item"><span>Allocated to tasks</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(r.allocated)) + '</strong></div>' +
              '<div class="budget-summary__item' + (r.remaining < 0 ? ' is-over' : '') + '"><span>Remaining</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(r.remaining)) + '</strong></div>' +
              '<div class="budget-summary__item"><span>Expected attendees</span><strong class="tabular-nums">' + r.attendees + '</strong></div>' +
            '</div>' +
            '<p class="card__subtitle">Task allocations update when organizers change task budgets.</p>' +
          '</section>' +
        '</div>' +
      '</div>';
  }

  function init(root) {
    if (!root) return;
  }

  EP.components = EP.components || {};
  EP.components.reports = { render: render, init: init };
})(window);
