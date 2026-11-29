/* ==========================================================================
   Event planning assistant — AI questions and local quick answers.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var MD = EP.options;

  function deadlineLabel(date) {
    return date ? 'Due ' + ui.formatShortDate(date) : 'No deadline recorded';
  }

  function responseFor(kind, event) {
    var reqs = store.getRequirementsForEvent(event.id);
    var tasks = store.getTasksForEvent(event.id);
    var incomplete = reqs.filter(function (r) { return !r.done; }).sort(function (a, b) {
      return (a.deadline || '9999-99-99').localeCompare(b.deadline || '9999-99-99');
    });
    var upcomingTasks = tasks.filter(function (t) { return t.status !== 'Completed'; }).sort(function (a, b) {
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99') || a.title.localeCompare(b.title);
    });

    if (!reqs.length && kind !== 'delegation') return 'No requirements are recorded for this event.';
    if (kind === 'requirements') {
      return incomplete.length
        ? 'Consider these remaining requirements: <ul>' + incomplete.slice(0, 5).map(function (r) {
            return '<li>' + ui.escapeHtml(r.name) + ' — ' + ui.escapeHtml(deadlineLabel(r.deadline)) + '</li>';
          }).join('') + '</ul>'
        : 'All recorded requirements for this event are marked complete.';
    }
    if (kind === 'delegation') {
      return upcomingTasks.length
        ? 'Open tasks by nearest deadline: <ul>' + upcomingTasks.slice(0, 5).map(function (t) {
            var names = store.getTaskAssigneeIds(t).map(function (id) { var m = store.getMember(id); return m ? m.name : ''; }).filter(Boolean);
            return '<li>' + ui.escapeHtml(t.title) + ' — ' + ui.escapeHtml(names.length ? names.join(', ') : 'unassigned') +
              ' · ' + ui.escapeHtml(deadlineLabel(t.dueDate)) + '</li>';
          }).join('') + '</ul>'
        : (tasks.length ? 'No open tasks remain for this event.' : 'No tasks are recorded for this event.');
    }
    if (kind === 'schedule') {
      return incomplete.length
        ? 'Remaining requirements by deadline: <ul>' + incomplete.slice(0, 5).map(function (r) {
            return '<li>' + ui.escapeHtml(deadlineLabel(r.deadline)) + ' — ' + ui.escapeHtml(r.name) + '</li>';
          }).join('') + '</ul>'
        : 'No unfinished requirements are recorded for this event.';
    }
    return incomplete.length
      ? incomplete.length + ' requirement' + (incomplete.length === 1 ? ' is' : 's are') + ' still incomplete for ' + ui.escapeHtml(event.title) + '.'
      : 'No gaps found in the recorded requirements for this event.';
  }

  function render() {
    var config = EP.assistantConfig;
    return '' +
      '<div class="ai-dock" id="aiDock">' +
        '<section class="ai-panel" id="aiPanel" aria-labelledby="aiTitle" hidden>' +
          '<div class="ai-panel__head"><h2 class="ai-panel__title" id="aiTitle">' + ui.icon('sparkles') + ' AI Assistant</h2>' +
            '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-action="ai-close" aria-label="Close assistant">' + ui.icon('x') + '</button></div>' +
          (config.enabled
            ? '<form class="ai-form" method="post">' +
                '<label for="aiQuestion">Ask about this event</label>' +
                '<textarea id="aiQuestion" name="question" rows="2" maxlength="' + config.maxQuestionLength +
                  '" required aria-describedby="aiPrivacy" placeholder="What should we tackle before Friday?"></textarea>' +
                '<p class="ai-panel__hint" id="aiPrivacy">Your question and selected planning records are sent to the AI provider. Leave personal information out of your question.</p>' +
                '<button class="btn btn--primary btn--sm" type="submit">Ask assistant</button>' +
              '</form>' +
              '<p class="ai-status" role="status"></p>' +
              '<div class="ai-response" id="aiResponse" aria-live="polite"></div>'
            : '<p class="ai-panel__hint">AI questions are not set up yet. Quick answers use this event’s records.</p>') +
          '<h3 class="ai-quick__title">Quick answers</h3>' +
          '<div class="ai-suggestions">' + MD.aiSuggestions.map(function (s) {
            return '<button type="button" class="ai-suggestion" data-ai-suggest="' + ui.escapeHtml(s.id) + '">' + ui.icon(s.icon) + ' ' + ui.escapeHtml(s.label) + '</button>';
          }).join('') + '</div>' +
          '<div class="ai-response" id="aiQuickResponse" aria-live="polite"></div>' +
        '</section>' +
        '<button type="button" class="ai-button" data-action="ai-toggle" aria-expanded="false" aria-controls="aiPanel">' +
          ui.icon('sparkles') + '<span>AI Assistant</span>' +
        '</button>' +
      '</div>';
  }

  function answerHtml(answer, event) {
    var eventUrl = EP.urls.events + '/' + encodeURIComponent(event.id);
    var facts = answer.facts.map(function (fact) {
      var section = fact.section === 'tasks' ? 'tasks' : 'details';
      return '<li>' + ui.escapeHtml(fact.text) + ' <a href="' + ui.escapeHtml(eventUrl + '/' + section) + '">' +
        (section === 'tasks' ? 'View tasks' : 'View details') + '</a></li>';
    }).join('');
    var suggestions = answer.suggestions.map(function (suggestion) {
      return '<li>' + ui.escapeHtml(suggestion) + '</li>';
    }).join('');
    var body = (facts ? '<h3>From your event</h3><ul>' + facts + '</ul>' : '') +
      (suggestions ? '<h3>Suggested next steps</h3><ul>' + suggestions + '</ul>' : '');
    return (body || '<p>I couldn’t answer that from this event’s planning records. Try asking about tasks, requirements, or deadlines.</p>') +
      (answer.recordsOmitted ? '<p>Some records were omitted. Unfinished items with deadlines were prioritized.</p>' : '');
  }

  function init(root, event) {
    if (!root) return;
    var dock = root.querySelector('#aiDock');
    var panel = root.querySelector('#aiPanel');
    var button = root.querySelector('[data-action="ai-toggle"]');
    if (!dock || !panel || !button) return;
    var form = panel.querySelector('.ai-form');
    var question = panel.querySelector('#aiQuestion');
    var quickResponse = panel.querySelector('#aiQuickResponse');

    function open(openIt) {
      panel.hidden = !openIt;
      button.setAttribute('aria-expanded', String(openIt));
      if (openIt) {
        (question || panel.querySelector('.ai-suggestion')).focus();
      }
    }

    if (form) {
      var submit = form.querySelector('[type="submit"]');
      var status = panel.querySelector('.ai-status');
      var response = panel.querySelector('#aiResponse');
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (submit.disabled) return;
        var text = question.value.trim();
        if (!text) { status.textContent = 'Enter a question about this event.'; question.focus(); return; }

        var userId = EP.account.getCurrentUserSync()?.id;
        submit.disabled = true;
        response.replaceChildren();
        status.textContent = 'Checking this event’s planning records…';
        try {
          var result = await store.askAboutEvent(event.id, text);
          status.textContent = '';
          if (EP.account.getCurrentUserSync()?.id === userId) response.innerHTML = answerHtml(result, event);
        } catch (error) {
          status.textContent = error instanceof TypeError ? 'Could not reach EventsHub. Try again or use Quick answers.' : error.message;
        } finally {
          submit.disabled = false;
        }
      });
    }

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-action="ai-toggle"]')) { open(panel.hidden); return; }
      if (e.target.closest('[data-action="ai-close"]')) { open(false); button.focus(); return; }
      var suggestion = e.target.closest('[data-ai-suggest]');
      if (suggestion) {
        quickResponse.innerHTML = responseFor(suggestion.getAttribute('data-ai-suggest'), event);
        if (EP.animations) EP.animations.pulse(quickResponse);
      }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { open(false); button.focus(); }
    });
  }

  EP.components = EP.components || {};
  EP.components.ai = { render: render, init: init };
})(window);
