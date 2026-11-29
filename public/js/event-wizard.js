/* ==========================================================================
   Four-step event creation wizard — frontend only, integer-cent arithmetic.
   Always opens on Step 1; discard confirmation only for modified drafts.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;

  var overlay, panel, stage, stepper, backBtn, continueBtn, createBtn, errorEl, metaEl, discard;
  var step = 1;
  var draft = null;
  var modified = false;
  var lastFocus = null;
  var discardOpen = false;

  var STEP_TITLES = {
    1: ['Event Details', 'Set up the core schedule, venue and budget for your event.'],
    2: ['Requirements', 'Add what needs to be prepared and how much it costs.'],
    3: ['Task Delegation', 'Create and assign the work for this event.'],
    4: ['Review & Create', 'Check the summary before saving to this browser.']
  };

  function blankDraft() {
    var today = ui.todayISO();
    return {
      event: {
        title: '', description: '', category: 'Workshop', date: today,
        startTime: '', endTime: '', venue: '', attendees: '25', budgetText: ''
      },
      requirements: [],
      tasks: []
    };
  }

  function init() {
    overlay = document.getElementById('wizardOverlay');
    if (!overlay) return;
    panel = overlay.querySelector('.wizard-panel');
    stage = document.getElementById('wizardStage');
    stepper = document.getElementById('wizardStepper');
    backBtn = document.getElementById('wizardBackBtn');
    continueBtn = document.getElementById('wizardContinueBtn');
    createBtn = document.getElementById('wizardCreateBtn');
    errorEl = document.getElementById('wizardError');
    metaEl = document.getElementById('wizardFooterMeta');
    discard = document.getElementById('wizardDiscardOverlay');

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-open-wizard]');
      if (trigger) { e.preventDefault(); open(); }
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay && !discardOpen) requestClose();
    });

    document.getElementById('wizardCloseBtn').addEventListener('click', requestClose);
    backBtn.addEventListener('click', function () { if (step > 1) gotoStep(step - 1); });
    continueBtn.addEventListener('click', function () { if (validateStep()) gotoStep(step + 1); });
    createBtn.addEventListener('click', createEvent);

    document.getElementById('wizardKeepEditingBtn').addEventListener('click', function () { setDiscard(false); });
    document.getElementById('wizardConfirmDiscardBtn').addEventListener('click', function () {
      draft = blankDraft();
      modified = false;
      setDiscard(false);
      close();
    });

    stepper.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-wizard-step]');
      if (!btn || btn.disabled) return;
      var target = Number(btn.getAttribute('data-wizard-step'));
      if (target < step) gotoStep(target);
    });

    overlay.addEventListener('input', handleFieldChange);
    overlay.addEventListener('change', handleFieldChange);
    overlay.addEventListener('click', handleRowActions);

    document.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (discardOpen) setDiscard(false);
        else requestClose();
        return;
      }
      var scope = discardOpen ? discard : panel;
      ui.trapFocus(scope, e);
    });
  }

  function open() {
    lastFocus = document.activeElement;
    draft = blankDraft();
    modified = false;
    step = 1;
    discardOpen = false;
    discard.hidden = true;
    errorEl.hidden = true;
    ui.setOverlay(overlay, true);
    renderStep();
    var first = stage.querySelector('input, select, textarea, button');
    if (first) global.setTimeout(function () { first.focus(); }, 40);
  }

  function close() {
    ui.setOverlay(overlay, false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  function requestClose() {
    if (modified) {
      setDiscard(true);
      var keep = document.getElementById('wizardKeepEditingBtn');
      if (keep) keep.focus();
    } else {
      close();
    }
  }

  function setDiscard(openIt) {
    discardOpen = openIt;
    discard.hidden = !openIt;
    if (openIt) {
      var keep = document.getElementById('wizardKeepEditingBtn');
      if (keep) keep.focus();
    } else {
      var closeBtn = document.getElementById('wizardCloseBtn');
      if (closeBtn) closeBtn.focus();
    }
  }

  function markModified() { modified = true; }

  function handleFieldChange(e) {
    var el = e.target;
    if (!el || !el.name) return;
    if (el.dataset.wizardCollection === 'requirement') {
      var ri = Number(el.dataset.index);
      if (draft.requirements[ri]) { draft.requirements[ri][el.name] = el.value; markModified(); }
      if (el.name === 'costText') updateBudgetSummary();
      return;
    }
    if (el.dataset.wizardCollection === 'task') {
      var ti = Number(el.dataset.index);
      if (draft.tasks[ti]) { draft.tasks[ti][el.name] = el.value; markModified(); }
      return;
    }
    if (Object.prototype.hasOwnProperty.call(draft.event, el.name)) {
      draft.event[el.name] = el.value;
      markModified();
      if (el.name === 'budgetText') updateBudgetSummary();
    }
  }

  function handleRowActions(e) {
    var addReq = e.target.closest('[data-action="add-requirement"]');
    if (addReq) {
      draft.requirements.push({ name: '', description: '', costText: '', deadline: draft.event.date || '' });
      markModified(); renderStep(); return;
    }
    var addTask = e.target.closest('[data-action="add-task"]');
    if (addTask) {
      draft.tasks.push({ title: '', description: '', assigneeId: store.getTeam()[0].id, deadline: draft.event.date || '', priority: 'Medium' });
      markModified(); renderStep(); return;
    }
    var remove = e.target.closest('[data-remove-row]');
    if (remove) {
      var kind = remove.getAttribute('data-remove-row');
      var index = Number(remove.getAttribute('data-index'));
      if (kind === 'requirement') draft.requirements.splice(index, 1);
      if (kind === 'task') draft.tasks.splice(index, 1);
      markModified(); renderStep();
    }
  }

  function updateBudgetSummary() {
    var total = store.parseCurrencyToCents(draft.event.budgetText);
    var allocated = draft.requirements.reduce(function (sum, r) { return sum + store.parseCurrencyToCents(r.costText); }, 0);
    var remaining = total - allocated;
    var el = stage.querySelector('#wizardBudgetSummary');
    if (!el) return;
    el.innerHTML = '' +
      '<div class="budget-summary__item"><span>Total budget</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(total)) + '</strong></div>' +
      '<div class="budget-summary__item"><span>Allocated</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(allocated)) + '</strong></div>' +
      '<div class="budget-summary__item' + (remaining < 0 ? ' is-over' : '') + '"><span>Remaining</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(remaining)) + '</strong></div>';
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  function optionList(values, selected) {
    return values.map(function (v) {
      return '<option value="' + ui.escapeHtml(v) + '"' + (v === selected ? ' selected' : '') + '>' + ui.escapeHtml(v) + '</option>';
    }).join('');
  }

  function stepOne() {
    var e = draft.event;
    return '' +
      '<form class="form-grid" id="wizardForm" autocomplete="off">' +
        '<div class="field field--full"><label for="evTitle">Event name *</label><input id="evTitle" name="title" value="' + ui.escapeHtml(e.title) + '" placeholder="e.g. Design Systems Roundtable" required></div>' +
        '<div class="field field--full"><label for="evDesc">Description</label><textarea id="evDesc" name="description" placeholder="What is this event about?">' + ui.escapeHtml(e.description) + '</textarea></div>' +
        '<div class="field"><label for="evCategory">Category</label><select id="evCategory" name="category">' + optionList(store.getCategories(), e.category) + '</select></div>' +
        '<div class="field"><label for="evVenue">Venue *</label><input id="evVenue" name="venue" value="' + ui.escapeHtml(e.venue) + '" placeholder="e.g. University Auditorium" required></div>' +
        '<div class="field"><label for="evDate">Event date *</label><input type="date" id="evDate" name="date" value="' + ui.escapeHtml(e.date) + '" required></div>' +
        '<div class="field"><label for="evAttendees">Expected attendees</label><input type="number" min="0" id="evAttendees" name="attendees" value="' + ui.escapeHtml(e.attendees) + '"></div>' +
        '<div class="field"><label for="evStart">Start time *</label><input type="time" id="evStart" name="startTime" value="' + ui.escapeHtml(e.startTime) + '" required></div>' +
        '<div class="field"><label for="evEnd">End time</label><input type="time" id="evEnd" name="endTime" value="' + ui.escapeHtml(e.endTime) + '"></div>' +
        '<div class="field field--full"><label for="evBudget">Total budget * (₱)</label>' +
          '<input id="evBudget" name="budgetText" inputmode="decimal" value="' + ui.escapeHtml(e.budgetText) + '" placeholder="12500" required>' +
          '<span class="field__hint">Whole pesos or decimals — calculations use integer cents.</span></div>' +
      '</form>';
  }

  function stepTwo() {
    var list = draft.requirements.length
      ? draft.requirements.map(function (r, i) {
          return '<div class="builder-row">' +
            '<input aria-label="Requirement name" name="name" data-wizard-collection="requirement" data-index="' + i + '" value="' + ui.escapeHtml(r.name) + '" placeholder="Requirement">' +
            '<input aria-label="Requirement description" name="description" data-wizard-collection="requirement" data-index="' + i + '" value="' + ui.escapeHtml(r.description) + '" placeholder="Description">' +
            '<input aria-label="Estimated cost" name="costText" data-wizard-collection="requirement" data-index="' + i + '" value="' + ui.escapeHtml(r.costText) + '" inputmode="decimal" placeholder="Cost">' +
            '<input type="date" aria-label="Requirement deadline" name="deadline" data-wizard-collection="requirement" data-index="' + i + '" value="' + ui.escapeHtml(r.deadline) + '">' +
            '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-remove-row="requirement" data-index="' + i + '" aria-label="Remove requirement">' + ui.icon('trash-2') + '</button>' +
          '</div>';
        }).join('')
      : '<div class="builder-empty">No requirements added yet. Add the items that must be prepared before the event.</div>';

    return '' +
      '<div class="builder-list">' + list +
        '<button type="button" class="btn btn--secondary btn--sm" data-action="add-requirement">' + ui.icon('plus') + ' Add Requirement</button>' +
      '</div>' +
      '<div class="budget-summary" id="wizardBudgetSummary">' +
        '<div class="budget-summary__item"><span>Total budget</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(store.parseCurrencyToCents(draft.event.budgetText))) + '</strong></div>' +
        '<div class="budget-summary__item"><span>Allocated</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(draft.requirements.reduce(function (s, r) { return s + store.parseCurrencyToCents(r.costText); }, 0))) + '</strong></div>' +
        '<div class="budget-summary__item"><span>Remaining</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(store.parseCurrencyToCents(draft.event.budgetText) - draft.requirements.reduce(function (s, r) { return s + store.parseCurrencyToCents(r.costText); }, 0))) + '</strong></div>' +
      '</div>';
  }

  function stepThree() {
    var members = store.getTeam();
    var list = draft.tasks.length
      ? draft.tasks.map(function (t, i) {
          return '<div class="builder-row builder-row--task">' +
            '<input aria-label="Task title" name="title" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.title) + '" placeholder="Task title">' +
            '<input aria-label="Task description" name="description" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.description) + '" placeholder="Description">' +
            '<select aria-label="Assigned member" name="assigneeId" data-wizard-collection="task" data-index="' + i + '">' +
              members.map(function (m) { return '<option value="' + ui.escapeHtml(m.id) + '"' + (m.id === t.assigneeId ? ' selected' : '') + '>' + ui.escapeHtml(m.name) + '</option>'; }).join('') +
            '</select>' +
            '<input type="date" aria-label="Task deadline" name="deadline" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.deadline) + '">' +
            '<select aria-label="Task priority" name="priority" data-wizard-collection="task" data-index="' + i + '">' + optionList(store.getPriorities(), t.priority) + '</select>' +
            '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-remove-row="task" data-index="' + i + '" aria-label="Remove task">' + ui.icon('trash-2') + '</button>' +
          '</div>';
        }).join('')
      : '<div class="builder-empty">No tasks added yet. You can add tasks later inside the event workspace.</div>';

    return '<div class="builder-list">' + list +
      '<button type="button" class="btn btn--secondary btn--sm" data-action="add-task">' + ui.icon('plus') + ' Add Task</button></div>';
  }

  function stepFour() {
    var e = draft.event;
    var total = store.parseCurrencyToCents(e.budgetText);
    var allocated = draft.requirements.reduce(function (s, r) { return s + store.parseCurrencyToCents(r.costText); }, 0);
    return '' +
      '<div class="review-grid">' +
        '<section class="review-block"><h3>Event details</h3><dl>' +
          '<div><dt>Name</dt><dd>' + ui.escapeHtml(e.title) + '</dd></div>' +
          '<div><dt>Date</dt><dd>' + ui.escapeHtml(ui.formatLongDate(e.date)) + '</dd></div>' +
          '<div><dt>Time</dt><dd>' + ui.escapeHtml(ui.formatTime(e.startTime)) + (e.endTime ? ' – ' + ui.escapeHtml(ui.formatTime(e.endTime)) : '') + '</dd></div>' +
          '<div><dt>Venue</dt><dd>' + ui.escapeHtml(e.venue) + '</dd></div>' +
          '<div><dt>Category</dt><dd>' + ui.escapeHtml(e.category) + '</dd></div>' +
          '<div><dt>Attendees</dt><dd>' + ui.escapeHtml(e.attendees || '0') + '</dd></div>' +
          '<div><dt>Budget</dt><dd>' + ui.escapeHtml(store.formatCurrency(total)) + '</dd></div>' +
        '</dl></section>' +
        '<section class="review-block"><h3>Budget allocations</h3><dl>' +
          '<div><dt>Requirements</dt><dd>' + draft.requirements.length + '</dd></div>' +
          '<div><dt>Allocated</dt><dd>' + ui.escapeHtml(store.formatCurrency(allocated)) + '</dd></div>' +
          '<div><dt>Remaining</dt><dd>' + ui.escapeHtml(store.formatCurrency(total - allocated)) + '</dd></div>' +
        '</dl></section>' +
        '<section class="review-block review-block--full"><h3>Requirements</h3>' +
          (draft.requirements.length ? '<ul class="review-list">' + draft.requirements.map(function (r) {
            return '<li><span>' + ui.escapeHtml(r.name || 'Untitled requirement') + '</span><span class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(store.parseCurrencyToCents(r.costText))) + '</span></li>';
          }).join('') + '</ul>' : '<p class="muted">No requirements added.</p>') +
        '</section>' +
        '<section class="review-block review-block--full"><h3>Assigned tasks</h3>' +
          (draft.tasks.length ? '<ul class="review-list">' + draft.tasks.map(function (t) {
            var m = store.getMember(t.assigneeId);
            return '<li><span>' + ui.escapeHtml(t.title || 'Untitled task') + '</span><span>' + ui.escapeHtml(m ? m.name : 'Unassigned') + '</span></li>';
          }).join('') + '</ul>' : '<p class="muted">No tasks added.</p>') +
        '</section>' +
      '</div>';
  }

  function collectStep() {
    var form = stage.querySelector('#wizardForm');
    if (!form) return;
    var data = new FormData(form);
    data.forEach(function (value, key) {
      if (Object.prototype.hasOwnProperty.call(draft.event, key)) draft.event[key] = String(value);
    });
  }

  function gotoStep(next) {
    if (next < 1 || next > 4) return;
    if (step < next && !validateStep()) return;
    if (next > 1) collectStep();
    step = next;
    renderStep();
  }

  function renderStep() {
    showError('');
    var titles = STEP_TITLES[step];
    document.getElementById('wizardTitle').textContent = titles[0];
    document.getElementById('wizardSubtitle').textContent = titles[1];
    metaEl.textContent = 'Step ' + step + ' of 4';
    stage.innerHTML = step === 1 ? stepOne() : step === 2 ? stepTwo() : step === 3 ? stepThree() : stepFour();

    stepper.querySelectorAll('[data-wizard-step]').forEach(function (btn) {
      var n = Number(btn.getAttribute('data-wizard-step'));
      btn.classList.toggle('is-active', n === step);
      btn.classList.toggle('is-complete', n < step);
      if (n === step) btn.setAttribute('aria-current', 'step'); else btn.removeAttribute('aria-current');
      if (n < step) btn.removeAttribute('disabled'); else btn.setAttribute('disabled', '');
    });

    backBtn.hidden = step === 1;
    continueBtn.hidden = step === 4;
    createBtn.hidden = step !== 4;
    if (EP.animations && !EP.animations.reduced()) {
      stage.style.animation = 'none';
      void stage.offsetWidth;
      stage.style.animation = '';
    }
    if (EP.ui) EP.ui.hydrateIcons(stage);
  }

  function validateStep() {
    if (step === 1) {
      collectStep();
      var e = draft.event;
      if (!String(e.title).trim()) { showError('Please enter an event name.'); return false; }
      if (!String(e.venue).trim()) { showError('Please enter a venue.'); return false; }
      if (!e.date) { showError('Please choose an event date.'); return false; }
      if (!e.startTime) { showError('Please enter a start time.'); return false; }
      if (e.endTime && e.endTime < e.startTime) { showError('End time must be after start time.'); return false; }
      if (store.parseCurrencyToCents(e.budgetText) <= 0) { showError('Enter a total budget greater than zero.'); return false; }
    }
    if (step === 2) {
      var budget = store.parseCurrencyToCents(draft.event.budgetText);
      var allocated = draft.requirements.reduce(function (s, r) { return s + store.parseCurrencyToCents(r.costText); }, 0);
      if (allocated > budget) {
        showError('Allocated costs exceed the total budget by ' + store.formatCurrency(allocated - budget) + '.');
        return false;
      }
    }
    showError('');
    return true;
  }

  function canPersist() {
    try {
      if (!global.localStorage) return false;
      var probe = 'ep.write.probe';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  }

  function createEvent() {
    if (!validateStep() || step !== 4) return;
    if (!canPersist()) {
      showError('LocalStorage is unavailable. Your draft is preserved — enable storage and try again.');
      return;
    }
    var e = draft.event;
    var event = {
      title: String(e.title).trim(),
      description: String(e.description || '').trim(),
      category: e.category || 'Other',
      date: e.date,
      startTime: e.startTime,
      endTime: e.endTime || '',
      venue: String(e.venue).trim(),
      attendees: Math.max(0, parseInt(e.attendees, 10) || 0),
      budgetCents: store.parseCurrencyToCents(e.budgetText),
      status: 'Planning',
      organizer: 'Demo Event Team',
      progress: 0
    };
    var tasks = draft.tasks.filter(function (t) { return String(t.title).trim(); }).map(function (t) {
      return {
        title: String(t.title).trim(), description: String(t.description || '').trim(),
        assigneeId: t.assigneeId, dueDate: t.deadline || e.date,
        priority: t.priority || 'Medium', status: 'Pending'
      };
    });
    var requirements = draft.requirements.filter(function (r) { return String(r.name).trim(); }).map(function (r) {
      return {
        name: String(r.name).trim(), description: String(r.description || '').trim(),
        costCents: store.parseCurrencyToCents(r.costText), deadline: r.deadline || e.date, done: false
      };
    });

    var created = store.addEvent(event, tasks, requirements);
    if (store.hadSaveError() || !created) {
      showError('The event could not be saved. Your draft is preserved.');
      return;
    }
    draft = blankDraft();
    modified = false;
    close();
    ui.toast('Event created — ' + created.title);
    if (EP.navigation) EP.navigation.go({ page: 'events', eventId: created.id, tab: 'details' });
  }

  EP.wizard = { init: init, open: open, isOpen: function () { return overlay && !overlay.hidden; } };
  init();
})(window);
