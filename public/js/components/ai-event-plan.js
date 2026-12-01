(function (global) {
  'use strict';

  var EP = global.EP;
  var escape = EP.ui.escapeHtml;
  var labels = {
    title: 'Event name', description: 'Description', category: 'Category', venue: 'Venue',
    date: 'Event date', startTime: 'Start time (PHT)', endTime: 'End time (PHT)',
    attendees: 'Expected attendees', budgetText: 'Total budget (₱)'
  };
  var essentials = {
    venue: 'type="text" maxlength="255"', date: 'type="date" max="9999-12-31"',
    startTime: 'type="time"', budgetText: 'inputmode="decimal" maxlength="24" pattern="[0-9]+([.][0-9]{1,2})?"',
    attendees: 'type="number" min="0" max="4294967295" step="1"'
  };

  function mount(region, initialBrief, callbacks) {
    var brief = initialBrief;
    var draftedBrief = '';
    var answers = {};
    var revision = '';
    var draft = null;
    var previous = null;
    var phase = 'brief';
    var pending = null;
    var clarified = false;
    var maxLength = EP.assistantConfig.maxQuestionLength;

    function missingFields() {
      var missing = Object.keys(essentials).filter(function (key) { return !draft.event[key]; });
      return missing.some(function (key) { return key !== 'attendees'; }) ? missing : [];
    }

    function valueLabel(key, value) {
      if (key === 'budgetText') return EP.store.formatCurrency(EP.store.parseCurrencyToCents(value));
      if (key === 'date') return EP.ui.formatLongDate(value);
      return value;
    }

    function taskList(plan) {
      if (!plan.tasks.length) return '<p class="muted">No tasks suggested.</p>';
      return '<ul class="review-list">' + plan.tasks.map(function (task) {
        var cost = task.estimateCents === null ? 'No cost estimate' : EP.store.formatCurrency(task.estimateCents) + ' estimate';
        return '<li><span><strong>' + escape(task.title) + '</strong>' +
          (task.requirement ? '<small>Requirement: ' + escape(task.requirement) + '</small>' : '') +
          (task.requirementDescription ? '<small>' + escape(task.requirementDescription) + '</small>' : '') +
          (task.instructions ? '<small>' + escape(task.instructions) + '</small>' : '') +
          '</span><span>' + escape((task.deadline ? task.deadline + ' · ' : '') + cost) + '</span></li>';
      }).join('') + '</ul>';
    }

    function preview() {
      var fields = Object.keys(labels).map(function (key) {
        var value = draft.event[key];
        var source = key === 'title' || key === 'description' || key === 'category' ? 'AI suggestion' : 'Provided by you';
        var optional = key === 'endTime' || key === 'attendees' || key === 'description';
        var changed = previous && previous.event[key] !== value
          ? '<small>Previously: ' + (previous.event[key] ? escape(valueLabel(key, previous.event[key])) : 'Not specified') + '</small>' : '';
        return '<div><dt>' + labels[key] + '</dt><dd>' +
          (value ? escape(valueLabel(key, value)) + '<small>' + source + '</small>'
            : (optional ? 'Not specified' : 'Still needed')) + changed + '</dd></div>';
      }).join('');
      var estimated = draft.tasks.reduce(function (sum, task) { return sum + (task.estimateCents ?? 0); }, 0);
      var total = EP.store.parseCurrencyToCents(draft.event.budgetText);
      var costs = draft.tasks.some(function (task) { return task.estimateCents !== null; })
        ? '<p>Estimated task costs: <strong>' + escape(EP.store.formatCurrency(estimated)) + '</strong></p>' : '';
      var over = total && estimated > total
        ? '<p class="wizard-budget-live__warning">Estimates are ' + escape(EP.store.formatCurrency(estimated - total)) + ' over your budget.</p>' : '';
      return '<div class="review-grid">' +
        '<section class="review-block review-block--full"><h3 tabindex="-1">Event details</h3><dl>' + fields + '</dl></section>' +
        '<section class="review-block review-block--full"><h3>Requirements and tasks</h3>' +
        '<p class="muted">All tasks are unassigned. Suggested deadlines and costs are editable in the wizard.</p>' +
        costs + over + taskList(draft) +
        (previous ? '<details><summary>Compare with the previous task list</summary>' + taskList(previous) + '</details>' : '') +
        '</section></div>';
    }

    function button(action, label) {
      return '<button type="button" class="btn btn--secondary" data-plan="' + action + '">' + label + '</button>';
    }

    function render(message, focus) {
      var main;
      var actions;
      var title;
      if (phase === 'brief') {
        title = 'Plan with AI';
        main = '<label class="field"><span>Describe your event</span>' +
          '<textarea name="brief" rows="4" maxlength="' + maxLength + '" required>' + escape(brief) + '</textarea></label>' +
          '<p class="muted">' + (EP.assistantConfig.enabled
            ? 'Your brief and planning instructions are sent to the AI provider. Leave out personal information.'
            : 'AI is currently unavailable. You can keep your brief and continue manually.') + '</p>';
        actions = EP.assistantConfig.enabled ? '<button class="btn btn--primary" type="submit">Draft my plan</button>' : '';
      } else if (phase === 'clarify') {
        title = 'Add missing details';
        main = '<p class="muted">Fill in what you know. You can leave any answer blank.</p><div class="form-grid">' +
          missingFields().map(function (key) {
            return '<label class="field"><span>' + labels[key] + '</span><input name="' + key + '" ' + essentials[key] +
              ' value="' + escape(answers[key] || '') + '"></label>';
          }).join('') + '</div>';
        actions = '<button class="btn btn--primary" type="submit">Continue to preview</button>' + button('skip', 'Skip');
      } else {
        title = 'Review your AI draft';
        main = preview() + '<label class="field"><span>What would you like to change?</span>' +
          '<textarea name="revision" rows="2" maxlength="' + maxLength + '" placeholder="For example: remove catering and set the budget to ₱5,000.">' +
          escape(revision) + '</textarea></label>';
        actions = '<button class="btn btn--primary" type="button" data-plan="apply">Apply draft</button>' +
          '<button class="btn btn--secondary" type="submit">Revise draft</button>';
      }
      callbacks.title(title);
      region.innerHTML = '<form class="wizard-ai-form">' + main +
        '<p class="wizard-ai-status" role="status"></p><div class="wizard-ai-actions">' + actions +
        button('manual', 'Continue manually') +
        (phase !== 'brief' ? button('back', 'Back to brief') : '') + '</div></form>';
      region.querySelector('[role="status"]').textContent = message || '';
      if (focus && document.getElementById('wizardDiscardOverlay').hidden) {
        region.querySelector(phase === 'preview' ? 'h3' : 'textarea, input')?.focus();
      }
    }

    async function request(fields, success, message) {
      var run = {};
      pending = run;
      var controls = Array.from(region.querySelectorAll('input, textarea, button:not([data-plan="manual"]):not([data-plan="back"])'));
      controls.forEach(function (control) { control.disabled = true; });
      var status = region.querySelector('[role="status"]');
      status.textContent = 'Preparing your draft…';
      try {
        var result = await EP.store.draftEvent(brief, fields);
        if (pending !== run) return;
        success(result);
        render(message, true);
      } catch (error) {
        if (pending === run) {
          status.textContent = error instanceof TypeError ? 'Could not connect. Try again or continue manually.' : error.message;
        }
      } finally {
        if (pending === run) pending = null;
        controls.forEach(function (control) { control.disabled = false; });
      }
    }

    // Attach listeners to this mount only; the wizard can replace the entire planner on exit.
    region.addEventListener('input', function (e) {
      var field = e.target;
      if (field.name === 'brief') brief = field.value;
      else if (field.name === 'revision') revision = field.value;
      else if (field.name in essentials) answers[field.name] = field.value;
      callbacks.modified();
    });

    region.addEventListener('submit', function (e) {
      e.preventDefault();
      if (pending) return;
      if (phase === 'brief') {
        brief = brief.trim();
        if (!brief || !EP.assistantConfig.enabled) return;
        if (brief === draftedBrief) {
          phase = !clarified && missingFields().length ? 'clarify' : 'preview';
          render('', true);
          return;
        }
        request({}, function (result) {
          draftedBrief = brief;
          draft = result;
          previous = null;
          answers = {};
          revision = '';
          clarified = false;
          phase = missingFields().length ? 'clarify' : 'preview';
        });
      } else if (phase === 'clarify') {
        var supplied = Object.fromEntries(Object.entries(answers).filter(function (entry) { return entry[1].trim() !== ''; }));
        if (supplied.budgetText) {
          var cents = EP.store.parseCurrencyToCents(supplied.budgetText);
          if (!Number.isSafeInteger(cents) || cents <= 0) {
            region.querySelector('[role="status"]').textContent = 'Enter a positive budget or leave it blank.';
            e.target.elements.budgetText.focus();
            return;
          }
        }
        if (!Object.keys(supplied).length) {
          clarified = true;
          phase = 'preview';
          render('', true);
          return;
        }
        request({ answers: supplied, previous: draft }, function (result) {
          draft = result;
          clarified = true;
          phase = 'preview';
        });
      } else if (revision.trim()) {
        request({ previous: draft, revision: revision.trim() }, function (result) {
          previous = draft;
          draft = result;
          revision = '';
        }, 'Revised draft ready. Changes are shown below.');
      } else {
        region.querySelector('[name="revision"]').focus();
      }
    });

    region.addEventListener('click', function (e) {
      var action = e.target.closest('[data-plan]')?.dataset.plan;
      if (action === 'back') {
        pending = null;
        phase = 'brief';
        render('', true);
      } else if (action === 'manual') {
        var known = {};
        if (brief.trim() === draftedBrief && draft) {
          for (var key of ['venue', 'date', 'startTime', 'endTime', 'attendees', 'budgetText']) {
            known[key] = (phase === 'clarify' && answers[key]?.trim()) || draft.event[key];
          }
        }
        callbacks.manual(brief, known);
      } else if (!pending && action === 'skip') {
        clarified = true;
        phase = 'preview';
        render('', true);
      } else if (!pending && action === 'apply') {
        callbacks.apply(brief, draft);
      }
    });

    render('', true);
    return function () { pending = null; };
  }

  EP.components.aiEventPlan = { mount: mount };
})(window);
