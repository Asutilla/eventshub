(function (global) {
  'use strict';

  var EP = global.EP;
  var escape = EP.ui.escapeHtml;
  var FIELDS = [
    { key: 'title', label: 'What should we call the event?', type: 'text', maxlength: 255 },
    { key: 'venue', label: 'Where will it take place?', type: 'text', maxlength: 255 },
    { key: 'date', label: 'What is the exact event date?', type: 'date' },
    { key: 'startTime', label: 'What time should it start?', type: 'time' },
    { key: 'attendees', label: 'How many attendees do you expect?', type: 'number', min: '0', max: '4294967295', optional: true },
    { key: 'budgetText', label: 'What is your total budget (₱)?', type: 'text', maxlength: 17 }
  ];
  var DEFAULT_REQUIREMENTS = ['Venue setup', 'Equipment and materials', 'Check-in supplies'];

  function mount(region, suggest, review, exit) {
    var step, event, suggestions, selected, idea, generation, pending;

    function reset() {
      step = -1;
      event = { category: 'Other' };
      suggestions = DEFAULT_REQUIREMENTS;
      selected = new Set();
      idea = '';
      generation = {};
      pending = false;
    }

    function begin(plan) {
      var proposed = plan?.event || {};
      event = Object.assign({}, proposed, {
        category: EP.store.getCategories().includes(proposed.category) ? proposed.category : 'Other'
      });
      suggestions = plan?.requirements?.length ? plan.requirements : DEFAULT_REQUIREMENTS;
      step = 0;
      render();
    }

    function list() {
      return suggestions.map(function (name, index) {
        return '<label class="ai-plan__choice"><input type="checkbox" name="requirement" value="' + index +
          '"' + (selected.has(name) ? ' checked' : '') + '> ' + escape(name) + '</label>';
      }).join('');
    }

    function render(message, focus = true) {
      var field = FIELDS[step];
      var zone = EP.campusClock.timeZone === 'Asia/Manila' ? 'PHT' : EP.campusClock.timeZone;
      var body;
      if (step === -1) {
        body = '<label for="aiEventIdea">Tell me about the event you want to run.</label>' +
          '<textarea id="aiEventIdea" name="idea" rows="3" maxlength="' + EP.assistantConfig.maxQuestionLength +
          '" placeholder="A photography workshop for 30 students…"' + (EP.assistantConfig.enabled ? '' : ' disabled') +
          '>' + escape(idea) + '</textarea>' +
          (EP.assistantConfig.enabled
            ? '<p class="ai-panel__hint">Suggest a plan uses one AI question and sends your idea to the AI provider. Leave out personal information.</p>' +
              '<button type="submit" class="btn btn--primary btn--sm">Suggest a plan</button>'
            : '<p class="ai-panel__hint">Live AI is unavailable. You can still fill in a plan.</p>') +
          '<button type="button" class="btn btn--secondary btn--sm" data-plan="manual">Fill in details myself</button>';
      } else if (field) {
        body = '<p class="ai-panel__hint">Event details · ' + (step + 1) + ' of ' + FIELDS.length + '</p>' +
          '<label for="aiPlanField">' + field.label +
          (field.key === 'startTime' ? ' (' + escape(zone) + ')' : '') +
          (field.optional ? ' (optional)' : '') + '</label>' +
          '<input id="aiPlanField" name="value" type="' + field.type + '" value="' + escape(event[field.key] || '') + '"' +
          (field.maxlength ? ' maxlength="' + field.maxlength + '"' : '') +
          (field.min ? ' min="' + field.min + '"' : '') + (field.max ? ' max="' + field.max + '"' : '') +
          (field.key === 'date' ? ' min="' + EP.ui.todayISO() + '" max="9999-12-31"' : '') +
          (field.key === 'budgetText' ? ' inputmode="decimal" pattern="[0-9]+([.][0-9]{1,2})?"' : '') +
          (field.optional ? '' : ' required') + '>' +
          '<button type="submit" class="btn btn--primary btn--sm">Continue</button>';
      } else {
        body = '<fieldset><legend>What should we prepare?</legend><p class="ai-panel__hint">Choose only what you need. These become preparation tasks, with no bookings or assignees.</p>' +
          '<div data-plan-choices>' + list() + '</div></fieldset>' +
          '<div class="ai-plan__custom"><label for="aiPlanCustom">Add my own</label>' +
          '<input id="aiPlanCustom" name="custom" maxlength="200"><button type="button" class="btn btn--secondary btn--sm" data-plan="add">Add</button></div>' +
          '<button type="submit" class="btn btn--primary btn--sm">Review event</button>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-plan="none">None — review event</button>';
      }

      region.innerHTML = '<button type="button" class="ai-quick-toggle" data-plan="exit">← Back to chat</button>' +
        '<h3>Plan an event</h3><form class="ai-plan__form">' + body +
        '<p role="status" class="ai-plan__status">' + escape(message || '') + '</p></form>';
      if (focus && !region.hidden) region.querySelector('input, textarea:not(:disabled), [data-plan="manual"]')?.focus();
    }

    function finish(includeRequirements) {
      var custom = region.querySelector('[name="custom"]').value.trim();
      if (includeRequirements && custom) selected.add(custom);
      var details = Object.assign({}, event);
      if (details.endTime && details.endTime < details.startTime) details.endTime = '';
      review({ event: details, requirements: includeRequirements ? Array.from(selected) : [] });
    }

    region.addEventListener('change', function (e) {
      if (e.target.name !== 'requirement') return;
      var name = suggestions[Number(e.target.value)];
      if (e.target.checked) selected.add(name);
      else selected.delete(name);
    });

    region.addEventListener('click', function (e) {
      var action = e.target.closest('[data-plan]')?.dataset.plan;
      if (action === 'exit') exit();
      if (pending) return;
      if (action === 'manual') begin();
      if (action === 'none') finish(false);
      if (action === 'add') {
        var custom = region.querySelector('[name="custom"]');
        var name = custom.value.trim();
        if (!name) { custom.focus(); return; }
        if (!suggestions.includes(name)) suggestions = suggestions.concat(name);
        selected.add(name);
        region.querySelector('[data-plan-choices]').innerHTML = list();
        custom.value = '';
        custom.focus();
      }
    });

    region.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (pending) return;
      var field = FIELDS[step];
      if (field) {
        var input = e.target.elements.namedItem('value');
        var value = input.value.trim();
        if (!value && !field.optional) { input.focus(); return; }
        if (field.key === 'budgetText') {
          var cents = EP.store.parseCurrencyToCents(value);
          if (!Number.isSafeInteger(cents) || cents <= 0) {
            region.querySelector('[role="status"]').textContent = 'Enter a budget greater than ₱0, with up to two decimal places.';
            input.focus();
            return;
          }
        }
        if (field.key === 'attendees' && value) value = String(Number(value));
        event[field.key] = value;
        step++;
        render();
        return;
      }
      if (step !== -1) { finish(true); return; }

      idea = e.target.elements.idea.value.trim();
      if (!idea) { e.target.elements.idea.focus(); return; }
      var request = generation;
      pending = true;
      e.target.querySelectorAll('button, textarea').forEach(function (control) { control.disabled = true; });
      region.querySelector('[role="status"]').textContent = 'Preparing suggestions…';
      try {
        var result = await suggest(idea);
        if (request === generation) begin(result.draft);
      } catch (error) {
        if (request === generation) render(error.message || 'Could not suggest a plan. You can fill in the details yourself.');
      } finally {
        if (request === generation) pending = false;
      }
    });

    reset();
    render('', false);
    return {
      reset: function () { reset(); render('', false); },
      open: function (initialIdea) {
        if (step === -1 && !pending && initialIdea && !region.querySelector('textarea').value.trim()) {
          idea = initialIdea;
          render('', false);
        }
        region.querySelector('[data-plan="exit"]').focus();
      }
    };
  }

  EP.components.aiEventPlan = { mount: mount };
})(window);
