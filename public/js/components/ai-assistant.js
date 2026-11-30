/* ==========================================================================
   EventsHub assistant — event planning and site help.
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

  function render(event) {
    var config = EP.assistantConfig;
    var topics = event ? MD.aiSuggestions : config.siteTopics;
    var questionLabel = event ? 'Ask about this event or planning' : 'Ask about EventsHub or campus event planning';
    var placeholder = event ? 'What should we tackle before Friday?' : 'What should I prepare for a campus workshop?';
    var privacy = 'Your question and recent chat' + (event ? ', along with selected event records,' : '') + ' are sent to the AI provider.';
    var unavailable = EP.account.getCurrentUserSync()
      ? 'AI questions are not set up yet. You can still use Quick answers.'
      : '<a href="' + ui.escapeHtml(EP.urls.account) + '">Sign in to ask a question</a>, or choose a Quick answer below.';
    return '' +
      '<div class="ai-dock" id="aiDock">' +
        '<section class="ai-panel" id="aiPanel" aria-labelledby="aiTitle" hidden>' +
          '<div class="ai-panel__head"><h2 class="ai-panel__title" id="aiTitle">' + ui.icon('sparkles') + ' AI Assistant</h2>' +
            '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-action="ai-close" aria-label="Close assistant">' + ui.icon('x') + '</button></div>' +
          (config.enabled
             ? '<div class="ai-chat" id="aiResponse" role="log" aria-label="Current conversation"></div>' +
               '<form class="ai-form" method="post">' +
                 '<label for="aiQuestion">' + questionLabel + '</label>' +
                 '<textarea id="aiQuestion" name="question" rows="2" maxlength="' + config.maxQuestionLength +
                   '" required aria-describedby="aiPrivacy" placeholder="' + placeholder + '"></textarea>' +
                 '<p class="ai-panel__hint" id="aiPrivacy">' + privacy + ' Leave personal information out of your question.</p>' +
                '<button class="btn btn--primary btn--sm" type="submit">Ask assistant</button>' +
              '</form>' +
               '<p class="ai-status" role="status"></p>'
             : '<p class="ai-panel__hint">' + unavailable + '</p>') +
          '<h3 class="ai-quick__title">Quick answers</h3>' +
           '<div class="ai-suggestions">' + topics.map(function (s) {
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
    var eventUrl = event ? EP.urls.events + '/' + encodeURIComponent(event.id) : null;
    var facts = event ? answer.facts.map(function (fact) {
      var section = fact.section === 'tasks' ? 'tasks' : 'details';
      return '<li>' + ui.escapeHtml(fact.text) + ' <a href="' + ui.escapeHtml(eventUrl + '/' + section) + '">' +
        (section === 'tasks' ? 'View tasks' : 'View details') + '</a></li>';
    }).join('') : '';
    var suggestions = answer.suggestions.map(function (suggestion) {
      return '<li>' + ui.escapeHtml(suggestion) + '</li>';
    }).join('');
    var body = '<p class="ai-answer">' + ui.escapeHtml(answer.answer) + '</p>' +
      (facts ? '<h3>From your event</h3><ul>' + facts + '</ul>' : '') +
      (suggestions ? '<h3>Suggested next steps</h3><ul>' + suggestions + '</ul>' : '');
    return body +
      (answer.recordsOmitted ? '<p>Some records were omitted. Unfinished items with deadlines were prioritized.</p>' : '');
  }

  async function currentToken(userId) {
    var token = await global.fetch(EP.assistantConfig.tokenUrl, { cache: 'no-store' });
    if (!token.ok) throw new Error('Could not reach EventsHub. Try again or use Quick answers.');
    var session = await token.json();
    if (!userId || session.userId !== userId) throw new Error('Your session has changed. Sign in again to ask a question.');
    return session.csrf;
  }

  async function askAboutSite(text, userId, history) {
    var csrf = await currentToken(userId);
    var response = await global.fetch(EP.assistantConfig.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ question: text, history: history, [EP.accountConfig.csrfName]: csrf })
    });
    var answer = await response.json().catch(function () { return {}; });
    if (!response.ok || typeof answer.answer !== 'string' || !Array.isArray(answer.facts) || !Array.isArray(answer.suggestions)) {
      throw new Error(answer.error || 'Could not ask the assistant. Try again or use Quick answers.');
    }
    return answer;
  }

  function quickAnswer(kind, event) {
    if (event) return responseFor(kind, event);
    var topic = EP.assistantConfig.siteTopics.find(function (item) { return item.id === kind; });
    if (!topic) return '';
    var url = EP.urls[topic.route];
    return '<p>' + ui.escapeHtml(topic.answer) +
      (url ? ' <a href="' + ui.escapeHtml(url) + '">Go to Events</a>' : '') + '</p>';
  }

  function mount(root, event) {
    root.innerHTML = render(event);
    var panel = root.querySelector('#aiPanel');
    var button = root.querySelector('[data-action="ai-toggle"]');
    var form = panel.querySelector('.ai-form');
    var question = panel.querySelector('#aiQuestion');
    var quickResponse = panel.querySelector('#aiQuickResponse');
    var siteQuestionRequested = false;
    var refreshingForms = new WeakSet();
    var refreshedForms = new WeakSet();

    if (form && !event) {
      document.addEventListener('submit', async function (submission) {
        var otherForm = submission.target;
        if (!siteQuestionRequested || submission.defaultPrevented || refreshedForms.has(otherForm)) return;
        var field = otherForm.elements.namedItem(EP.accountConfig.csrfName);
        if (!field) return;
        // A site question rotates the token while existing page forms are still open.
        submission.preventDefault();
        if (refreshingForms.has(otherForm)) return;
        refreshingForms.add(otherForm);
        try {
          field.value = await currentToken(EP.account.getCurrentUserSync()?.id);
          refreshedForms.add(otherForm);
          otherForm.requestSubmit(submission.submitter || undefined);
        } catch (error) {
          ui.toast(error.message, 'warning');
        } finally {
          refreshingForms.delete(otherForm);
          refreshedForms.delete(otherForm);
        }
      });
    }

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
      var history = [];
      global.addEventListener('pagehide', function () {
        history = [];
        response.replaceChildren();
        question.value = '';
        status.textContent = '';
      });
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (submit.disabled) return;
        var text = question.value.trim();
        if (!text) { status.textContent = 'Enter a question.'; question.focus(); return; }

        var userId = EP.account.getCurrentUserSync()?.id;
        var currentChat = history;
        submit.disabled = true;
        status.textContent = 'Preparing your answer…';
        if (!event) siteQuestionRequested = true;
        try {
          var result = event ? await store.askAboutEvent(event.id, text, history) : await askAboutSite(text, userId, history);
          if (history !== currentChat || EP.account.getCurrentUserSync()?.id !== userId) return;
          status.textContent = '';
          var exchange = document.createElement('article');
          exchange.className = 'ai-response';
          exchange.innerHTML = '<p class="ai-chat__question"><strong>You:</strong> ' + ui.escapeHtml(text) + '</p>' + answerHtml(result, event);
          response.appendChild(exchange);
          response.scrollTop = response.scrollHeight;
          var reply = [result.answer].concat(result.suggestions, result.facts.map(function (fact) { return fact.text; })).join('\n');
          history.push({ question: text, reply: Array.from(reply).slice(0, EP.assistantConfig.historyReplyLength).join('') });
          if (history.length > EP.assistantConfig.historyTurns) history.shift();
          if (question.value.trim() === text) question.value = '';
        } catch (error) {
          if (history === currentChat && EP.account.getCurrentUserSync()?.id === userId) {
            status.textContent = error instanceof TypeError ? 'Could not reach EventsHub. Try again or use Quick answers.' : error.message;
          }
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
        quickResponse.innerHTML = quickAnswer(suggestion.getAttribute('data-ai-suggest'), event);
        if (EP.animations) EP.animations.pulse(quickResponse);
      }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { open(false); button.focus(); }
    });
  }

  EP.components = EP.components || {};
  EP.components.ai = { mount: mount };
})(window);
