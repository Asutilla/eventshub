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
    return {
      totalTasks: p.totalTasks,
      completedTasks: p.completedTasks,
      todoTasks: p.todoTasks,
      completion: p.totalTasks ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0,
      preparation: p.overall,
      requirements: p.totalRequirements,
      doneRequirements: p.doneRequirements,
      budget: store.getBudgetSummary(event.id),
      attendees: event.attendees ?? 'Not specified',
      attendance: event.attendance ?? { registered: 0, total: 0, qr: 0, byName: 0 }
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

  function barRow(label, value, max, suffix) {
    var pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
    return '<div class="report-bar"><div class="report-bar__top"><span>' + ui.escapeHtml(label) + '</span><span class="tabular-nums">' + ui.escapeHtml(value + (suffix || '')) + '</span></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div></div>';
  }

  function eventSummary(report) {
    var budget = report.budget;
    var attendance = report.attendance;
    var unknown = attendance.total - attendance.qr - attendance.byName;
    var fill = budget.overBudget ? 100 : budget.percent;
    var currency = function (cents) { return ui.escapeHtml(store.formatCurrency(cents)); };
    var allocationLabel = budget.overBudget && budget.totalBudgetCents === 0 ? 'No budget set' : budget.percent + '% allocated';

    return '<section class="card anim-item report-summary" aria-labelledby="reportSummaryTitle">' +
      '<span class="section-mini-title">Budget &amp; attendance</span>' +
      '<h2 class="section-heading" id="reportSummaryTitle">Event summary</h2>' +
      '<p class="report-summary__balance' + (budget.overBudget ? ' is-over' : '') + '">' +
        '<strong class="tabular-nums">' + currency(Math.abs(budget.remainingCents)) + '</strong> ' +
        '<span>' + (budget.overBudget ? 'over budget' : 'remaining') + '</span></p>' +
      '<p class="report-summary__allocation tabular-nums">' + currency(budget.allocatedCents) + ' of ' +
        currency(budget.totalBudgetCents) + ' allocated to tasks</p>' +
      '<div class="progress-track" aria-hidden="true"><div class="progress-fill' + (budget.overBudget ? ' is-over' : '') +
        '" style="width:' + fill + '%"></div></div>' +
      '<p class="report-summary__percent tabular-nums">' + allocationLabel + '</p>' +
      '<dl class="report-summary__attendance">' +
        attendanceRow('Expected attendees', report.attendees) +
        attendanceRow('Registered attendees', attendance.registered) +
        attendanceRow('Checked in', attendance.total, 'total') +
        attendanceRow('By QR scanner', attendance.qr, 'method') +
        attendanceRow('By name', attendance.byName, 'method') +
        (unknown > 0 ? attendanceRow('Method not recorded', unknown, 'method') : '') +
      '</dl>' +
      '</section>';
  }

  function attendanceRow(label, count, kind) {
    return '<div' + (kind ? ' class="report-summary__attendance-' + kind + '"' : '') +
      '><dt>' + label + '</dt><dd class="tabular-nums">' + ui.escapeHtml(count) + '</dd></div>';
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
            (r.totalTasks
              ? '<div class="report-bars">' +
                  barRow('To do', r.todoTasks, r.totalTasks) +
                  barRow('Completed', r.completedTasks, r.totalTasks) +
                '</div>'
              : '<p class="card__subtitle">No tasks added yet.</p>') +
          '</section>' +
          eventSummary(r) +
        '</div>' +
      '</div>';
  }

  function init(root) {
    if (!root) return;
  }

  EP.components = EP.components || {};
  EP.components.reports = { render: render, init: init };
})(window);
