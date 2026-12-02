/* ==========================================================================
   Four-step event creation wizard — integer-cent arithmetic.
   Both creation paths use the same four editable steps.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var assigneePicker = EP.components.assigneePicker;

  var overlay, panel, stage, stepper, backBtn, continueBtn, createBtn, errorEl, metaEl, discard, customDialog;
  var step = 1;
  var draft = null;
  var modified = false;
  var saving = false;
  var lastFocus = null;
  var discardOpen = false;
  var mode = 'choose';
  var stopPlanner = null;

  var STEP_TITLES = {
    1: ['Event Details', 'Set up the core schedule, venue and budget for your event.'],
    2: ['Requirements', 'Add what needs to be prepared and how much it costs.'],
    3: ['Task Delegation', 'Create and assign the work for this event.'],
    4: ['Review & Create', 'Check the summary before creating your event.']
  };

  var CAMPUS_VENUES = [
    'Room 505', 'Inday Pining Teatro', 'Inday Terising Auditorium',
    'UV Gymnasium', 'Multimedia Center', 'UV Quadrangle'
  ];

  function campusVenue(value) {
    var normalized = String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
    if (normalized === 'uv gym') normalized = 'uv gymnasium';
    return CAMPUS_VENUES.find(function (venue) { return venue.toLowerCase() === normalized; }) || '';
  }

  var REQUIREMENT_CATALOG = [
    { id: 'food', group: 'Food and Logistics', name: 'Food and beverages', description: 'Meals, snacks, hydration stations, and catering coordination.', icon: 'utensils', task: 'Coordinate food and beverages' },
    { id: 'decor', group: 'Food and Logistics', name: 'Decorations', description: 'Stage styling, banners, entrance signage, and thematic props.', icon: 'sparkles', task: 'Prepare event decorations' },
    { id: 'tables', group: 'Food and Logistics', name: 'Tables and chairs', description: 'Seating layout, registration tables, and VIP or speaker arrangements.', icon: 'armchair', task: 'Arrange tables and chairs' },
    { id: 'venue', group: 'Food and Logistics', name: 'Venue preparation', description: 'Room booking, floor setup, directional signs, and pre-event inspection.', icon: 'building-2', task: 'Prepare the venue' },
    { id: 'transport', group: 'Food and Logistics', name: 'Transportation', description: 'Shuttle coordination, guest pickup, and equipment hauling.', icon: 'bus', task: 'Coordinate transportation' },
    { id: 'sound', group: 'Equipment and Technical', name: 'Sound system', description: 'Microphones, speakers, audio mixer, and sound checks.', icon: 'volume-2', task: 'Set up the sound system' },
    { id: 'lighting', group: 'Equipment and Technical', name: 'Lighting', description: 'Stage spotlights, ambient lighting cues, and power checks.', icon: 'lightbulb', task: 'Set up event lighting' },
    { id: 'projection', group: 'Equipment and Technical', name: 'Projector and presentation equipment', description: 'Display, HDMI adapters, presentation laptop, and backup files.', icon: 'presentation', task: 'Prepare presentation equipment' },
    { id: 'program', group: 'Program and Media', name: 'Program and hosting', description: 'Event flow script, emcees, cue sheets, and speaker transitions.', icon: 'mic', task: 'Prepare the program and hosting' },
    { id: 'photo', group: 'Program and Media', name: 'Photography and videography', description: 'Event documentation, highlight reels, and post-event media.', icon: 'camera', task: 'Coordinate photo and video coverage' },
    { id: 'publicity', group: 'Program and Media', name: 'Invitations and publicity', description: 'Posters, announcements, RSVP tracking, and social teasers.', icon: 'megaphone', task: 'Prepare invitations and publicity' },
    { id: 'safety', group: 'Operations and Safety', name: 'Security and safety', description: 'Crowd flow, campus marshals, emergency exits, and first-aid readiness.', icon: 'shield-check', task: 'Coordinate event safety' },
    { id: 'cleanup', group: 'Operations and Safety', name: 'Cleanup and waste management', description: 'Trash segregation bins, egress sweep, and venue turnover checklist.', icon: 'trash-2', task: 'Coordinate cleanup and waste management' },
    { id: 'budget-collection', group: 'Financial and Administrative', name: 'Budget collection', description: 'Collect officer dues, org funds, or approved activity contributions.', icon: 'coins', task: 'Coordinate budget collection' },
    { id: 'procurement', group: 'Financial and Administrative', name: 'Purchasing and procurement', description: 'Supplier quotes, purchase requests, receipts, and reimbursements.', icon: 'receipt', task: 'Coordinate purchasing and procurement' },
    { id: 'registration-materials', group: 'Financial and Administrative', name: 'Registration materials', description: 'Attendance sheets, ID tags, lanyards, and check-in booth kits.', icon: 'clipboard-list', task: 'Prepare registration materials' },
    { id: 'certificates-awards', group: 'Financial and Administrative', name: 'Certificates and awards', description: 'Speaker tokens, participant certificates, medals, and plaques.', icon: 'award', task: 'Prepare certificates and awards' }
  ];

  function blankDraft(ai = false) {
    return {
      ai: ai,
      requestKey: Array.from(global.crypto.getRandomValues(new Uint32Array(4)), function (n) { return n.toString(16).padStart(8, '0'); }).join(''),
      event: {
        title: '', description: '', category: ai ? '' : 'Workshop', date: ai ? '' : ui.todayISO(),
        startTime: '', endTime: '', venue: '', attendees: ai ? '' : '25', budgetText: ''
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
    customDialog = document.getElementById('customRequirementDialog');

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-open-wizard]');
      if (trigger) { e.preventDefault(); open(); }
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay && !discardOpen) requestClose();
    });

    document.getElementById('wizardCloseBtn').addEventListener('click', requestClose);
    backBtn.addEventListener('click', function () { if (step > 1) gotoStep(step - 1); });
    continueBtn.addEventListener('click', function () { gotoStep(step + 1); });
    createBtn.addEventListener('click', createEvent);

    document.getElementById('wizardKeepEditingBtn').addEventListener('click', function () { setDiscard(false); });
    document.getElementById('wizardConfirmDiscardBtn').addEventListener('click', function () {
      modified = false;
      setDiscard(false);
      close();
    });
    document.getElementById('cancelCustomRequirementBtn').addEventListener('click', function () { customDialog.close(); });
    document.getElementById('customRequirementForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('customRequirementName');
      var name = input.value.trim();
      if (!name) { input.focus(); return; }
      addCatalogRequirement({ id: 'custom-' + Date.now().toString(36), group: 'Custom Requirements', name: name, description: 'Custom event requirement.', icon: 'plus', task: 'Prepare ' + name });
      customDialog.close();
      input.value = '';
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
    stage.addEventListener('click', function (e) {
      if (mode !== 'choose') return;
      var choice = e.target.closest('[data-wizard-start]')?.dataset.wizardStart;
      if (choice === 'ai') startPlanner('');
      if (choice === 'manual') startWizard(blankDraft());
    });

    document.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (customDialog.open) return;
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

  function open(brief, returnFocus) {
    if (!overlay || !overlay.hidden) return false;
    if (!EP.account.getCurrentUserSync()) {
      ui.toast('Sign in to create an event.');
      global.location.assign(EP.urls.account);
      return;
    }
    lastFocus = returnFocus || document.activeElement;
    modified = typeof brief === 'string' && Boolean(brief.trim());
    discardOpen = false;
    discard.hidden = true;
    errorEl.hidden = true;
    ui.setOverlay(overlay, true);
    if (typeof brief === 'string') startPlanner(brief);
    else showChoices();
    return true;
  }

  function setMode(next) {
    stopPlanner?.();
    stopPlanner = null;
    mode = next;
    stepper.hidden = next !== 'wizard';
    metaEl.closest('.wizard-footer').hidden = next !== 'wizard';
    showError('');
  }

  function setHeading(title, subtitle) {
    document.getElementById('wizardTitle').textContent = title;
    document.getElementById('wizardSubtitle').textContent = subtitle;
    document.getElementById('wizardBody').scrollTop = 0;
  }

  function showChoices() {
    setMode('choose');
    setHeading('New Event', 'Choose how to start. Both options use the same event wizard.');
    stage.innerHTML = '<div class="wizard-start-options">' +
      '<button type="button" class="btn btn--secondary" data-wizard-start="ai">Plan with AI</button>' +
      '<button type="button" class="btn btn--secondary" data-wizard-start="manual">Start manually</button></div>';
    stage.querySelector('button').focus();
  }

  function startPlanner(brief) {
    setMode('planner');
    stage.innerHTML = '<div></div>';
    stopPlanner = EP.components.aiEventPlan.mount(stage.firstElementChild, brief, {
      title: function (title) { setHeading(title, 'Review your suggestions before adding them to the wizard.'); },
      modified: markModified,
      apply: function (idea, plan) { startWizard(importPlan(idea, plan)); },
      manual: function (idea, known) {
        var manual = blankDraft(true);
        manual.brief = idea;
        Object.assign(manual.event, known);
        startWizard(manual);
      }
    });
  }

  function importPlan(brief, plan) {
    var imported = blankDraft(true);
    imported.brief = brief;
    Object.assign(imported.event, plan.event);
    var usedCatalog = new Set();
    plan.tasks.forEach(function (task, index) {
      var requirementId = '';
      if (task.requirement) {
        requirementId = 'ai-req-' + index;
        var catalog = REQUIREMENT_CATALOG.find(function (entry) { return entry.id === task.catalogId; });
        if (catalog && usedCatalog.has(catalog.id)) catalog = null;
        if (catalog) usedCatalog.add(catalog.id);
        imported.requirements.push({ id: requirementId, catalogId: catalog?.id || '', name: task.requirement,
          description: task.requirementDescription, deadline: '', costText: '' });
      }
      var cents = task.estimateCents;
      imported.tasks.push({ requirementId: requirementId, title: task.title, description: '', instructions: task.instructions,
        assignees: [], deadline: task.deadline, budgetText: cents === null ? '' : (cents / 100).toFixed(2), estimated: cents !== null });
    });
    return imported;
  }

  function initializeVenue() {
    var suggestedVenue = String(draft.event.venue || '').trim();
    draft.venueChoice = campusVenue(suggestedVenue) || (suggestedVenue ? 'other' : '');
    draft.otherVenue = draft.venueChoice === 'other' ? suggestedVenue : '';
    if (draft.venueChoice !== 'other') draft.event.venue = draft.venueChoice;
  }

  function startWizard(nextDraft) {
    setMode('wizard');
    draft = nextDraft;
    initializeVenue();
    step = 1;
    renderStep();
    stage.querySelector('input')?.focus();
  }

  function close() {
    stopPlanner?.();
    stopPlanner = null;
    draft = null;
    stage.replaceChildren();
    ui.setOverlay(overlay, false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  function requestClose() {
    if (saving) return;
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
    if (mode !== 'wizard' || !el || !el.name) return;
    if (el.name === 'venueChoice') {
      draft.venueChoice = el.value;
      draft.event.venue = el.value === 'other' ? draft.otherVenue : el.value;
      var otherField = stage.querySelector('#otherVenueField');
      var otherInput = stage.querySelector('#evOtherVenue');
      otherField.hidden = el.value !== 'other';
      otherInput.disabled = el.value !== 'other';
      otherInput.required = el.value === 'other';
      markModified();
      return;
    }
    if (el.name === 'otherVenue') {
      draft.otherVenue = el.value;
      if (draft.venueChoice === 'other') draft.event.venue = el.value;
      markModified();
      return;
    }
    if (el.dataset.wizardCollection === 'requirement') {
      var ri = Number(el.dataset.index);
      if (draft.requirements[ri]) { draft.requirements[ri][el.name] = el.value; markModified(); }
      if (el.name === 'costText') updateBudgetSummary();
      return;
    }
    if (el.dataset.wizardCollection === 'task') {
      var ti = Number(el.dataset.index);
      if (draft.tasks[ti]) {
        draft.tasks[ti][el.name] = el.value;
        markModified();
        if (el.name === 'budgetText') updateBudgetSummary();
      }
      return;
    }
    if (Object.prototype.hasOwnProperty.call(draft.event, el.name)) {
      draft.event[el.name] = el.value;
      markModified();
      if (el.name === 'budgetText') updateBudgetSummary();
    }
  }

  function handleRowActions(e) {
    if (mode !== 'wizard') return;
    var requirementCard = e.target.closest('[data-requirement-id]');
    if (requirementCard) {
      toggleRequirement(requirementCard.getAttribute('data-requirement-id'));
      return;
    }
    var addCustom = e.target.closest('[data-action="add-custom-requirement"]');
    if (addCustom) {
      customDialog.showModal();
      document.getElementById('customRequirementName').focus();
      return;
    }
    var addTask = e.target.closest('[data-action="add-task"]');
    if (addTask) {
      draft.tasks.push({ title: '', description: '', assignees: [], deadline: defaultDeadline(), budgetText: '', instructions: '' });
      markModified(); renderStep(); return;
    }
    var remove = e.target.closest('[data-remove-row]');
    if (remove) {
      var kind = remove.getAttribute('data-remove-row');
      var index = Number(remove.getAttribute('data-index'));
      if (kind === 'requirement') {
        var removedRequirement = draft.requirements.splice(index, 1)[0];
        if (removedRequirement) draft.tasks = draft.tasks.filter(function (t) { return t.requirementId !== removedRequirement.id; });
      }
      if (kind === 'task') {
        var removedTask = draft.tasks.splice(index, 1)[0];
        if (removedTask && removedTask.requirementId) draft.requirements = draft.requirements.filter(function (r) { return r.id !== removedTask.requirementId; });
      }
      markModified(); renderStep();
    }
  }

  function toggleRequirement(id) {
    var existing = draft.requirements.findIndex(function (r) { return r.catalogId === id; });
    if (existing >= 0) {
      var removed = draft.requirements.splice(existing, 1)[0];
      draft.tasks = draft.tasks.filter(function (t) { return t.requirementId !== removed.id; });
    } else {
      var item = REQUIREMENT_CATALOG.find(function (r) { return r.id === id; }) || draft.requirements.filter(function (r) { return r.catalogId === id; })[0];
      if (item) addCatalogRequirement(item);
    }
    markModified(); renderStep();
  }

  function addCatalogRequirement(item) {
    var requirementId = 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    draft.requirements.push({ id: requirementId, catalogId: item.id, name: item.name, description: item.description, costText: '', deadline: defaultDeadline() });
    draft.tasks.push({ requirementId: requirementId, title: item.task || item.name, description: item.description, assignees: [], deadline: defaultDeadline(), budgetText: '', instructions: '' });
    markModified(); renderStep();
  }

  function updateBudgetSummary() {
    var total = store.parseCurrencyToCents(draft.event.budgetText);
    var allocated = draft.tasks.reduce(function (sum, task) { return sum + store.parseCurrencyToCents(task.budgetText); }, 0);
    var el = stage.querySelector('#wizardBudgetSummary');
    if (!el) return;
    el.innerHTML = budgetSummaryMarkup(total, allocated);
  }

  function budgetSummaryMarkup(total, allocated) {
    var remaining = total - allocated;
    var percent = total ? Math.round((allocated / total) * 100) : 0;
    var width = Math.max(0, Math.min(100, percent));
    return '' +
      '<div class="wizard-budget-live__heading"><strong>Live budget allocation</strong><span class="badge' + (remaining < 0 ? ' badge--warning' : '') + '">' + percent + '%</span></div>' +
      '<div class="wizard-budget-live__numbers">' +
        '<div><span>Total budget</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(total)) + '</strong></div>' +
        '<div><span>Allocated</span><strong class="tabular-nums">' + ui.escapeHtml(store.formatCurrency(allocated)) + '</strong></div>' +
        '<div><span>Remaining</span><strong class="tabular-nums' + (remaining < 0 ? ' is-over' : '') + '">' + ui.escapeHtml(store.formatCurrency(remaining)) + '</strong></div>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill' + (remaining < 0 ? ' is-over' : '') + '" style="width:' + width + '%"></div></div>' +
      (remaining < 0 ? '<p class="wizard-budget-live__warning" role="status">Task allocations exceed the event budget by ' + ui.escapeHtml(store.formatCurrency(-remaining)) + '.</p>' : '');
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
    var zone = ui.escapeHtml(EP.campusClock.timeZone === 'Asia/Manila' ? 'PHT' : EP.campusClock.timeZone);
    return '' +
      (draft.brief ? '<details class="wizard-brief"><summary>Your original brief</summary><p>' + ui.escapeHtml(draft.brief) + '</p></details>' : '') +
      '<form class="form-grid" id="wizardForm" autocomplete="off">' +
        '<div class="field field--full"><label for="evTitle">Event name *</label><input id="evTitle" name="title" maxlength="255" value="' + ui.escapeHtml(e.title) + '" placeholder="e.g. Design Systems Roundtable" required></div>' +
        '<div class="field field--full"><label for="evDesc">Description</label><textarea id="evDesc" name="description" maxlength="10000" placeholder="What is this event about?">' + ui.escapeHtml(e.description) + '</textarea></div>' +
        '<div class="field"><label for="evCategory">Category *</label><select id="evCategory" name="category" required>' + (draft.ai ? '<option value="">Choose a category</option>' : '') + optionList(store.getCategories(), e.category) + '</select></div>' +
        '<div class="field"><label for="evVenue">Venue *</label><select id="evVenue" name="venueChoice" required>' +
          '<option value="">Choose a venue</option>' + optionList(CAMPUS_VENUES, draft.venueChoice) +
          '<option value="other"' + (draft.venueChoice === 'other' ? ' selected' : '') + '>Other (specify a campus venue)</option></select></div>' +
        '<div class="field field--full" id="otherVenueField"' + (draft.venueChoice === 'other' ? '' : ' hidden') + '>' +
          '<label for="evOtherVenue">Campus venue name *</label><input id="evOtherVenue" name="otherVenue" maxlength="255" value="' +
          ui.escapeHtml(draft.otherVenue) + '" placeholder="Enter a venue within the campus"' +
          (draft.venueChoice === 'other' ? ' required' : ' disabled') + '></div>' +
        '<div class="field"><label for="evDate">Event date *</label><input type="date" id="evDate" name="date" value="' + ui.escapeHtml(e.date) + '" required></div>' +
        '<div class="field"><label for="evAttendees">Expected attendees</label><input type="number" min="0" max="4294967295" step="1" id="evAttendees" name="attendees" value="' + ui.escapeHtml(e.attendees) + '"></div>' +
        '<div class="field"><label for="evStart">Start time (' + zone + ') *</label><input type="time" id="evStart" name="startTime" value="' + ui.escapeHtml(e.startTime) + '" required></div>' +
        '<div class="field"><label for="evEnd">End time (' + zone + ')</label><input type="time" id="evEnd" name="endTime" value="' + ui.escapeHtml(e.endTime) + '"></div>' +
        '<div class="field field--full"><label for="evBudget">Total budget * (₱)</label>' +
          '<input id="evBudget" name="budgetText" inputmode="decimal" value="' + ui.escapeHtml(e.budgetText) + '" placeholder="12500" required>' +
          '<span class="field__hint">Whole pesos or decimals — calculations use integer cents.</span></div>' +
      '</form>';
  }

  function stepTwo() {
    var groups = [];
    REQUIREMENT_CATALOG.forEach(function (item) { if (groups.indexOf(item.group) < 0) groups.push(item.group); });
    var cards = groups.map(function (group) {
      return '<section class="requirement-group"><h3 class="requirement-group__title">' + ui.escapeHtml(group) + '</h3><div class="requirement-grid">' +
        REQUIREMENT_CATALOG.filter(function (item) { return item.group === group; }).map(function (item) {
          var selected = draft.requirements.some(function (r) { return r.catalogId === item.id; });
          return '<button type="button" class="requirement-card' + (selected ? ' is-selected' : '') + '" data-requirement-id="' + ui.escapeHtml(item.id) + '" aria-pressed="' + selected + '">' +
            '<span class="requirement-card__icon">' + ui.icon(item.icon) + '</span><span class="requirement-card__check" aria-hidden="true">' + (selected ? '✓' : '') + '</span>' +
            '<strong>' + ui.escapeHtml(item.name) + '</strong><span>' + ui.escapeHtml(item.description) + '</span></button>';
        }).join('') + '</div></section>';
    }).join('');
    var total = store.parseCurrencyToCents(draft.event.budgetText);
    var allocated = draft.tasks.reduce(function (sum, task) { return sum + store.parseCurrencyToCents(task.budgetText); }, 0);
    var custom = draft.requirements.map(function (item, index) {
      if (draft.ai) {
        var field = ' data-wizard-collection="requirement" data-index="' + index + '"';
        return '<article class="requirement-custom wizard-ai-requirement"><div class="field">' +
          '<label>Requirement name<input name="name" required maxlength="255"' + field + ' value="' + ui.escapeHtml(item.name) + '"></label>' +
          '<label>Description<textarea name="description" maxlength="10000"' + field + '>' + ui.escapeHtml(item.description) + '</textarea></label></div>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-remove-row="requirement" data-index="' + index + '">Remove</button></article>';
      }
      if (REQUIREMENT_CATALOG.some(function (entry) { return entry.id === item.catalogId; })) return '';
      return '<div class="requirement-custom"><strong>' + ui.escapeHtml(item.name) + '</strong>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-remove-row="requirement" data-index="' + index +
        '" aria-label="Remove ' + ui.escapeHtml(item.name) + '">Remove</button></div>';
    }).join('');
    return cards + custom + '<section class="requirement-custom"><div><strong>Others</strong><p>Add a custom requirement for this event.</p></div><button type="button" class="btn btn--secondary btn--sm" data-action="add-custom-requirement">Add Custom</button></section>' +
      '<p class="meta-text">' + draft.requirements.length + ' requirements selected. Each selected item creates a task in the next step.</p>' +
      '<section class="wizard-budget-live" id="wizardBudgetSummary" aria-label="Live budget allocation">' + budgetSummaryMarkup(total, allocated) + '</section>';
  }

  function assignmentSummaryMarkup() {
    var assigned = draft.tasks.filter(function (task) { return task.assignees.length; });
    var unique = new Set(assigned.flatMap(function (task) {
      return task.assignees.map(function (member) { return member.id; });
    }));
    return '<div><span>Responsibilities</span><strong>' + draft.tasks.length +
      '</strong><span>Assigned</span><strong>' + assigned.length +
      '</strong><span>Unassigned</span><strong>' + (draft.tasks.length - assigned.length) +
      '</strong><span>Unique members</span><strong>' + unique.size + '</strong></div>';
  }

  function defaultDeadline() {
    return draft.ai ? '' : draft.event.date;
  }

  function stepThree() {
    var total = store.parseCurrencyToCents(draft.event.budgetText);
    var allocated = draft.tasks.reduce(function (sum, task) { return sum + store.parseCurrencyToCents(task.budgetText); }, 0);
    var list = draft.tasks.length ? draft.tasks.map(function (t, i) {
      return '<article class="delegation-card"><header><div>' +
        (t.requirementId && !draft.ai ? '<h3>' + ui.escapeHtml(t.title) + '</h3>' : '<label>Task title<input name="title" maxlength="255" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.title) + '" required></label>') +
        '<p data-assignee-count>' + t.assignees.length + ' member(s) selected</p></div></header>' +
        assigneePicker.markup('wizard-assignees-' + i) +
        '<div class="delegation-fields">' +
         '<label>Deadline<input type="date" max="9999-12-31" name="deadline" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.deadline) + '"></label>' +
         '<label>' + (t.estimated ? 'Estimated cost (₱)' : 'Allocated budget (₱)') + '<input inputmode="decimal" name="budgetText" data-wizard-collection="task" data-index="' + i + '" value="' + ui.escapeHtml(t.budgetText) + '" placeholder="0"></label>' +
        '<label class="delegation-fields__wide">Additional instructions<textarea name="instructions" data-wizard-collection="task" data-index="' + i + '" placeholder="Optional details for assigned members">' + ui.escapeHtml(t.instructions) + '</textarea></label></div>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-remove-row="task" data-index="' + i + '">Remove responsibility</button></article>';
    }).join('') : '<div class="builder-empty">No requirements selected. You can continue without tasks or add a task here.</div>';
    return '<section class="wizard-budget-live" id="wizardBudgetSummary" aria-label="Live budget allocation">' + budgetSummaryMarkup(total, allocated) + '</section>' +
      '<div class="delegation-summary">' + assignmentSummaryMarkup() + '</div>' +
      '<div class="delegation-list">' + list + '<button type="button" class="btn btn--secondary btn--sm" data-action="add-task">' + ui.icon('plus') + ' Add Responsibility</button></div>';
  }

  function mountAssigneePickers() {
    stage.querySelectorAll('[data-assignee-picker]').forEach(function (root, index) {
      var task = draft.tasks[index];
      assigneePicker.mount(root, {
        selected: task.assignees,
        teammates: function () {
          var teammates = new Map();
          draft.tasks.forEach(function (otherTask) {
            if (otherTask === task) return;
            otherTask.assignees.forEach(function (member) { teammates.set(member.id, member); });
          });
          return Array.from(teammates.values());
        },
        onChange: function (members) {
          task.assignees = members;
          root.closest('.delegation-card').querySelector('[data-assignee-count]').textContent = members.length + ' member(s) selected';
          stage.querySelector('.delegation-summary').innerHTML = assignmentSummaryMarkup();
          markModified();
        }
      });
    });
  }

  function stepFour() {
    var e = draft.event;
    var total = store.parseCurrencyToCents(e.budgetText);
    var allocated = draft.tasks.reduce(function (s, task) { return s + store.parseCurrencyToCents(task.budgetText); }, 0);
    return '' +
      '<div class="review-grid">' +
        '<section class="review-block"><h3>Event details</h3><dl>' +
          '<div><dt>Name</dt><dd>' + ui.escapeHtml(e.title) + '</dd></div>' +
          '<div><dt>Date</dt><dd>' + ui.escapeHtml(ui.formatLongDate(e.date)) + '</dd></div>' +
          '<div><dt>Time</dt><dd>' + ui.escapeHtml(ui.formatTime(e.startTime)) + (e.endTime ? ' – ' + ui.escapeHtml(ui.formatTime(e.endTime)) : '') + '</dd></div>' +
          '<div><dt>Venue</dt><dd>' + ui.escapeHtml(e.venue) + '</dd></div>' +
          '<div><dt>Category</dt><dd>' + ui.escapeHtml(e.category) + '</dd></div>' +
          '<div><dt>Attendees</dt><dd>' + ui.escapeHtml(e.attendees || (draft.ai ? 'Not specified' : '0')) + '</dd></div>' +
          '<div><dt>Budget</dt><dd>' + ui.escapeHtml(store.formatCurrency(total)) + '</dd></div>' +
        '</dl></section>' +
        '<section class="review-block"><h3>Budget allocations</h3><dl>' +
          '<div><dt>Requirements</dt><dd>' + draft.requirements.length + '</dd></div>' +
          '<div><dt>Responsibilities</dt><dd>' + draft.tasks.length + '</dd></div>' +
          '<div><dt>Allocated</dt><dd>' + ui.escapeHtml(store.formatCurrency(allocated)) + '</dd></div>' +
          '<div><dt>Remaining</dt><dd' + (allocated > total ? ' class="is-over"' : '') + '>' + ui.escapeHtml(store.formatCurrency(total - allocated)) + '</dd></div>' +
        '</dl>' + (allocated > total ? '<p class="wizard-budget-live__warning" role="status">Task allocations exceed the event budget by ' + ui.escapeHtml(store.formatCurrency(allocated - total)) + '.</p>' : '') + '</section>' +
        '<section class="review-block review-block--full"><h3>Requirements</h3>' +
          (draft.requirements.length ? '<ul class="review-list">' + draft.requirements.map(function (r) {
            return '<li><span>' + ui.escapeHtml(r.name || 'Untitled requirement') + '</span><span>' + ui.escapeHtml(r.description || '') + '</span></li>';
          }).join('') + '</ul>' : '<p class="muted">No requirements added.</p>') +
        '</section>' +
        '<section class="review-block review-block--full"><h3>Tasks</h3>' +
          (draft.tasks.length ? '<ul class="review-list">' + draft.tasks.map(function (t) {
            var assignees = t.assignees.map(function (member) { return member.name; });
            var cost = t.budgetText ? store.formatCurrency(store.parseCurrencyToCents(t.budgetText)) + (t.estimated ? ' estimate' : '') : 'No cost entered';
            return '<li><span>' + ui.escapeHtml(t.title || 'Untitled task') + '<small>' + ui.escapeHtml(t.instructions || '') + '</small></span><span>' + ui.escapeHtml(assignees.length ? assignees.join(', ') : 'Unassigned') + '<br>' + ui.escapeHtml((t.deadline || 'No deadline') + ' · ' + cost) + '</span></li>';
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
    draft.venueChoice = form.elements.namedItem('venueChoice').value;
    if (draft.venueChoice === 'other') draft.otherVenue = form.elements.namedItem('otherVenue').value;
    draft.event.venue = draft.venueChoice === 'other' ? draft.otherVenue : draft.venueChoice;
  }

  function gotoStep(next) {
    if (saving) return;
    if (next < 1 || next > 4) return;
    if (step < next && !validateStep(step)) return;
    if (next > 1) collectStep();
    step = next;
    renderStep();
  }

  function renderStep() {
    showError('');
    var titles = STEP_TITLES[step];
    var isAdmin = EP.account.getCurrentUserSync()?.isAdmin;
    var subtitle = titles[1];
    if (step === 4 && isAdmin) {
      subtitle = 'No approval is required. The event stays private until you open registration.';
    } else if (step === 4) {
      subtitle = 'Your event will stay private. You can submit it for campus review from Event Details when ready.';
    }
    setHeading(titles[0], subtitle);
    metaEl.textContent = 'Step ' + step + ' of 4';
    stage.innerHTML = step === 1 ? stepOne() : step === 2 ? stepTwo() : step === 3 ? stepThree() : stepFour();
    if (step === 3) mountAssigneePickers();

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
    createBtn.textContent = 'Create private event';
    if (EP.animations && !EP.animations.reduced()) {
      stage.style.animation = 'none';
      void stage.offsetWidth;
      stage.style.animation = '';
    }
    if (EP.ui) EP.ui.hydrateIcons(stage);
  }

  function validCurrency(text, min) {
    var cents = store.parseCurrencyToCents(text);
    return /^(?:₱\s*)?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text.trim())
      && Number.isSafeInteger(cents) && cents >= min;
  }

  function validationError(target, selector, message) {
    if (step !== target) {
      step = target;
      renderStep();
    }
    showError(message);
    stage.querySelector(selector)?.focus();
    return false;
  }

  function validateStep(target) {
    if (target === 1) {
      if (step === 1) collectStep();
      var e = draft.event;
      var invalid = [
        [!e.title.trim(), '#evTitle', 'Please enter an event name.'],
        [!store.getCategories().includes(e.category), '#evCategory', 'Please choose a category.'],
        [!CAMPUS_VENUES.includes(draft.venueChoice) && draft.venueChoice !== 'other', '#evVenue', 'Please choose a venue.'],
        [draft.venueChoice === 'other' && !draft.otherVenue.trim(), '#evOtherVenue', 'Please enter a campus venue.'],
        [draft.venueChoice === 'other' && draft.otherVenue.trim().length > 255, '#evOtherVenue', 'Campus venue names must be 255 characters or fewer.'],
        [!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(e.date), '#evDate', 'Please choose a valid event date.'],
        [!e.startTime, '#evStart', 'Please enter a start time.'],
        [e.endTime && e.endTime < e.startTime, '#evEnd', 'End time cannot be before the start time.'],
        [e.attendees !== '' && (!/^\d+$/.test(e.attendees) || Number(e.attendees) > 4294967295), '#evAttendees', 'Enter a valid whole number of expected attendees.'],
        [!validCurrency(e.budgetText, 1), '#evBudget', 'Enter a total budget greater than zero, with up to two decimal places.']
      ].find(function (check) { return check[0]; });
      if (invalid) return validationError(target, invalid[1], invalid[2]);
    } else if (target === 2) {
      var requirement = draft.requirements.findIndex(function (row) { return !row.name.trim(); });
      if (requirement !== -1) return validationError(target, '[name="name"][data-index="' + requirement + '"]', 'Enter a name for each requirement.');
    } else if (target === 3) {
      for (var [index, task] of draft.tasks.entries()) {
        if (!task.title.trim()) return validationError(target, '[name="title"][data-index="' + index + '"]', 'Enter a title for each responsibility.');
        if (task.deadline && !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(task.deadline)) {
          return validationError(target, '[name="deadline"][data-index="' + index + '"]', 'Enter a valid task deadline or leave it blank.');
        }
        if (task.budgetText.trim() && !validCurrency(task.budgetText, 0)) {
          return validationError(target, '[name="budgetText"][data-index="' + index + '"]', 'Enter a valid peso amount for the task.');
        }
      }
    }
    showError('');
    return true;
  }

  async function createEvent() {
    if (saving || step !== 4 || ![1, 2, 3].every(validateStep)) return;
    var currentUser = EP.account && EP.account.getCurrentUserSync ? EP.account.getCurrentUserSync() : null;
    if (!currentUser) {
      showError('Sign in before creating an event so you can manage its tasks.');
      return;
    }
    var e = draft.event;
    var event = {
      title: String(e.title).trim(),
      description: String(e.description || '').trim(),
      category: e.category,
      date: e.date,
      startTime: e.startTime,
      endTime: e.endTime || '',
      venue: String(e.venue).trim(),
      attendees: draft.ai && e.attendees === '' ? null : Number(e.attendees),
      budgetCents: store.parseCurrencyToCents(e.budgetText),
      status: 'Planning'
    };
    var tasks = draft.tasks.filter(function (t) { return String(t.title).trim(); }).map(function (t) {
      return {
        title: String(t.title).trim(), description: String(t.description || '').trim(),
        requirementId: t.requirementId || '',
        assigneeIds: t.assignees.map(function (member) { return member.id; }),
        dueDate: t.deadline || defaultDeadline(),
        budgetCents: store.parseCurrencyToCents(t.budgetText), instructions: String(t.instructions || '').trim()
      };
    });
    var requirements = draft.requirements.filter(function (r) { return String(r.name).trim(); }).map(function (r) {
      return {
        id: r.id, name: String(r.name).trim(), description: String(r.description || '').trim(), catalogId: r.catalogId || '',
        costCents: store.parseCurrencyToCents(r.costText), deadline: r.deadline || defaultDeadline(), done: false
      };
    });

    saving = createBtn.disabled = true;
    var created;
    try {
      created = await store.addEvent(event, tasks, requirements, draft.requestKey);
    } catch (error) {
      showError(error.message + ' Your draft is preserved.');
      return;
    } finally {
      saving = createBtn.disabled = false;
    }
    modified = false;
    close();
    ui.toast('Private event created — ' + created.title);
    global.location.assign(EP.urls.events + '/' + encodeURIComponent(created.id) + '/details');
  }

  EP.wizard = { init: init, open: open, isOpen: function () { return overlay && !overlay.hidden; } };
  init();
})(window);
