/* ==========================================================================
   Contextual AI Assistant — simulated, rule-based, event-scoped.
   No API calls, no network, no generated external data.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var MD = EP.MOCK_DATA || { aiSuggestions: [] };

  function responseFor(kind, event) {
    var reqs = store.getRequirementsForEvent(event.id);
    var tasks = store.getTasksForEvent(event.id);
    var incomplete = reqs.filter(function (r) { return !r.done; });
    var upcomingTasks = tasks.filter(function (t) { return t.status !== 'Completed'; }).sort(function (a, b) {
      return String(a.dueDate || '').localeCompare(String(b.dueDate || '')) || String(a.title || '').localeCompare(String(b.title || ''));
    });
    var deadlines = reqs.slice().sort(function (a, b) {
      return String(a.deadline || '').localeCompare(String(b.deadline || ''));
    });

    if (kind === 'requirements') {
      return incomplete.length
        ? 'Consider these remaining requirements: <ul>' + incomplete.slice(0, 5).map(function (r) {
            return '<li>' + ui.escapeHtml(r.name) + ' (due ' + ui.escapeHtml(ui.formatShortDate(r.deadline)) + ')</li>';
          }).join('') + '</ul>'
        : 'All recorded requirements for this event are marked complete.';
    }
    if (kind === 'delegation') {
      return upcomingTasks.length
        ? 'Open tasks by nearest deadline: <ul>' + upcomingTasks.slice(0, 5).map(function (t) {
            var names = store.getTaskAssigneeIds(t).map(function (id) { var m = store.getMember(id); return m ? m.name : ''; }).filter(Boolean);
            return '<li>' + ui.escapeHtml(t.title) + ' — ' + ui.escapeHtml(names.length ? names.join(', ') : 'unassigned') + '</li>';
          }).join('') + '</ul>'
        : 'No open tasks remain for this event.';
    }
    if (kind === 'schedule') {
      var upcoming = deadlines.filter(function (d) { return !d.done; });
      return upcoming.length
        ? 'Suggested preparation order: <ul>' + upcoming.slice(0, 5).map(function (d) {
            return '<li>' + ui.escapeHtml(ui.formatShortDate(d.deadline)) + ' — ' + ui.escapeHtml(d.name) + '</li>';
          }).join('') + '</ul>'
        : 'No outstanding deadlines remain in the recorded checklist.';
    }
    return incomplete.length
      ? incomplete.length + ' requirement' + (incomplete.length === 1 ? ' is' : 's are') + ' still incomplete for ' + ui.escapeHtml(event.title) + '.'
      : 'No gaps found in the recorded requirements for this event.';
  }

  function render(event) {
    return '' +
      '<div class="ai-dock" id="aiDock">' +
        '<div class="ai-panel" id="aiPanel" hidden>' +
          '<div class="ai-panel__head"><span class="ai-panel__title">' + ui.icon('sparkles') + ' AI Assistant</span>' +
            '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-action="ai-close" aria-label="Close assistant">' + ui.icon('x') + '</button></div>' +
          '<p class="ai-panel__hint">Simulated demonstration · rule-based suggestions from this event only. No AI API is used.</p>' +
          '<div class="ai-suggestions">' + (MD.aiSuggestions || []).map(function (s) {
            return '<button type="button" class="ai-suggestion" data-ai-suggest="' + ui.escapeHtml(s.id) + '">' + ui.icon(s.icon) + ' ' + ui.escapeHtml(s.label) + '</button>';
          }).join('') + '</div>' +
          '<div class="ai-response" id="aiResponse" hidden></div>' +
        '</div>' +
        '<button type="button" class="ai-button" data-action="ai-toggle" aria-expanded="false" aria-controls="aiPanel">' +
          ui.icon('sparkles') + '<span>AI Assistant</span>' +
        '</button>' +
      '</div>';
  }

  function init(root, event) {
    if (!root) return;
    var dock = root.querySelector('#aiDock');
    var panel = root.querySelector('#aiPanel');
    var button = root.querySelector('[data-action="ai-toggle"]');
    if (!dock || !panel || !button) return;

    function open(openIt) {
      panel.hidden = !openIt;
      button.setAttribute('aria-expanded', String(openIt));
      if (openIt) {
        var first = panel.querySelector('.ai-suggestion');
        if (first) first.focus();
      }
    }

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-action="ai-toggle"]')) { open(panel.hidden); return; }
      if (e.target.closest('[data-action="ai-close"]')) { open(false); button.focus(); return; }
      var suggestion = e.target.closest('[data-ai-suggest]');
      if (suggestion) {
        var response = panel.querySelector('#aiResponse');
        response.innerHTML = responseFor(suggestion.getAttribute('data-ai-suggest'), event);
        response.hidden = false;
        if (EP.animations) EP.animations.pulse(response);
      }
    });
  }

  EP.components = EP.components || {};
  EP.components.ai = { render: render, init: init };
})(window);
