/* ==========================================================================
   Planner tab — requirements, milestones, budget allocations, deadlines.
   All values derive from the selected event's shared-store records.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;

  function render(event) {
    var reqs = store.getRequirementsForEvent(event.id);
    var progress = store.getProgress(event.id);
    var allocated = reqs.reduce(function (sum, r) { return sum + (Number(r.costCents) || 0); }, 0);
    var remaining = (Number(event.budgetCents) || 0) - allocated;
    var pct = event.budgetCents ? Math.min(100, Math.round((allocated / event.budgetCents) * 100)) : 0;
    var milestones = reqs.slice().sort(function (a, b) {
      return String(a.deadline || '').localeCompare(String(b.deadline || ''));
    });

    return '' +
      '<div class="panel-grid">' +
        '<section class="card anim-item">' +
          '<div class="card__header"><div><span class="section-mini-title">Requirements checklist</span>' +
            '<h2 class="section-heading">Event requirements</h2></div>' +
            '<span class="badge badge--success">' + progress.doneRequirements + '/' + progress.totalRequirements + ' done</span></div>' +
          (reqs.length ? '<div class="requirement-list">' + reqs.map(function (r) {
            return '<div class="requirement-item' + (r.done ? ' is-done' : '') + '" data-requirement-row="' + ui.escapeHtml(r.id) + '">' +
              '<button type="button" class="requirement-item__check' + (r.done ? ' is-done' : '') + '" data-toggle-requirement="' + ui.escapeHtml(r.id) + '" aria-pressed="' + !!r.done + '" aria-label="Mark ' + ui.escapeHtml(r.name) + ' as ' + (r.done ? 'not done' : 'done') + '">' +
                (r.done ? ui.icon('check') : '') + '</button>' +
              '<span class="requirement-item__body">' +
                '<span class="requirement-item__name">' + ui.escapeHtml(r.name) + '</span>' +
                '<span class="requirement-item__desc">' + ui.escapeHtml(r.description || 'No description') + ' · Due ' + ui.escapeHtml(ui.formatShortDate(r.deadline)) + '</span>' +
              '</span>' +
              '<span class="requirement-item__cost tabular-nums">' + ui.escapeHtml(store.formatCurrency(r.costCents)) + '</span>' +
            '</div>';
          }).join('') + '</div>' : '<div class="empty-state">' + ui.icon('list-checks') + '<strong>No requirements yet</strong><p>Requirements from the creation wizard appear here.</p></div>') +
        '</section>' +

        '<div class="panel-grid" style="align-content:start;">' +
          '<section class="card anim-item">' +
            '<span class="section-mini-title">Preparation</span>' +
            '<h2 class="section-heading">Milestones &amp; deadlines</h2>' +
            (milestones.length ? '<div class="milestone-list">' + milestones.map(function (m) {
              return '<div class="milestone' + (m.done ? ' is-done' : '') + '">' +
                '<span class="milestone__dot"></span>' +
                '<span class="milestone__name">' + ui.escapeHtml(m.name) + '</span>' +
                '<span class="milestone__date">' + ui.escapeHtml(ui.formatShortDate(m.deadline)) + '</span>' +
              '</div>';
            }).join('') + '</div>' : '<p class="muted">No deadlines available.</p>') +
          '</section>' +

          '<section class="card anim-item">' +
            '<span class="section-mini-title">Budget</span>' +
            '<h2 class="section-heading">Allocations</h2>' +
            '<div class="budget-summary">' +
              '<div class="budget-summary__item"><span>Total budget</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(event.budgetCents)) + '</strong></div>' +
              '<div class="budget-summary__item"><span>Allocated</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(allocated)) + '</strong></div>' +
              '<div class="budget-summary__item' + (remaining < 0 ? ' is-over' : '') + '"><span>Remaining</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(remaining)) + '</strong></div>' +
            '</div>' +
            '<div class="progress-track" style="margin-top:16px;"><div class="progress-fill' + (pct >= 100 ? ' progress-fill--warn' : '') + '" style="width:' + pct + '%"></div></div>' +
            '<p class="card__subtitle">' + pct + '% of the event budget is allocated to requirements.</p>' +
          '</section>' +
        '</div>' +

        '<section class="card panel-grid--wide anim-item" style="grid-column:1/-1;">' +
          '<div class="meta-row"><span><strong>Planning progress</strong></span><span class="tabular-nums">' + progress.overall + '% complete</span></div>' +
          '<div class="progress-track" style="margin-top:10px;"><div class="progress-fill" style="width:' + progress.overall + '%"></div></div>' +
          '<p class="card__subtitle">Based on completed requirements and tasks for this event only.</p>' +
        '</section>' +
      '</div>';
  }

  function init(root, event) {
    if (!root) return;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-toggle-requirement]');
      if (!btn || !root.contains(btn)) return;
      var req = store.toggleRequirement(btn.getAttribute('data-toggle-requirement'));
      if (req) ui.toast(req.done ? 'Requirement marked complete' : 'Requirement reopened');
    });
  }

  EP.components = EP.components || {};
  EP.components.planner = { render: render, init: init };
})(window);
