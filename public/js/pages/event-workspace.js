/* ==========================================================================
   Individual event workspace — shell lives in app/Views/pages/event.php.
   JS hydrates the event-specific head, panel and AI dock from the store.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var unsubscribe = null;

  var TABS = ['details', 'planner', 'tasks', 'reports'];

  function statusBadge(event) {
    if (event.archived) return '<span class="badge badge--quiet">Archived</span>';
    var cls = event.status === 'Confirmed' || event.status === 'Completed' ? 'badge--success' :
      event.status === 'In Progress' ? 'badge--warning' : '';
    return '<span class="badge ' + cls + '"><i class="status-dot' + (cls === 'badge--success' ? ' status-dot--success' : '') + '"></i>' + ui.escapeHtml(event.status || 'Planning') + '</span>';
  }

  function row(label, value) {
    return '<div class="info-list__row"><span>' + ui.escapeHtml(label) + '</span><span>' + ui.escapeHtml(value === null || value === undefined ? '—' : value) + '</span></div>';
  }

  function registrationControls(event) {
    var open = event.registrationStatus === 'open' && event.registrationCanOpen;
    var status = event.registrationStatus === 'private' ? 'Private' : (open ? 'Open' : 'Closed');
    var blockers = event.hasStarted ? [] : store.getTasksForEvent(event.id).filter(function (task) {
      return task.requiredForRegistration && task.status !== 'Completed';
    });
    var taskUrl = ui.escapeHtml(EP.urls.events + '/' + encodeURIComponent(event.id) + '/tasks');
    var description = status === 'Private' ? 'Opening registration publishes the event details to students and guests.' :
      'New sign-ups stop when registration closes or the event starts.';
    if (status === 'Private' && !event.hasApproval) {
      description = 'Registration stays private until a campus admin approves the event and you open it.';
    }
    return '<section class="card event-control-card" aria-labelledby="registrationTitle">' +
      '<h2 class="section-heading" id="registrationTitle">Student registration</h2>' +
      '<p class="muted">' + description + '</p>' +
      (blockers.length ? '<div class="registration-blockers" id="registrationBlockers"><strong>' +
        (open ? 'Finish these tasks before reopening registration.' : 'Required tasks to finish before opening registration:') +
        '</strong><ul>' + blockers.map(function (task) {
          return '<li><a href="' + taskUrl + '#task-' + ui.escapeHtml(encodeURIComponent(task.id)) + '">' +
            ui.escapeHtml(task.title) + '</a></li>';
        }).join('') + '</ul></div>' : '') +
      '<div class="event-control-actions"><span class="badge">' + status + '</span>' +
      (event.registrationCanOpen ? '<button type="button" class="btn btn--secondary btn--sm" data-registration-open="' + !open + '"' +
        (!open && blockers.length ? ' disabled aria-describedby="registrationBlockers"' : '') + '>' +
        (open ? 'Close registration' : 'Open registration') + '</button>' : '') +
      (status !== 'Private' ? '<a class="btn btn--ghost btn--sm" href="' + ui.escapeHtml(EP.urls.events + '/' + encodeURIComponent(event.id) + '/info') + '">Public details</a>' : '') +
      '</div></section>';
  }

  function archiveControls(event) {
    return '<section class="card event-control-card" aria-labelledby="archiveTitle">' +
      '<div class="card__header"><div class="card__title-group">' +
        '<h2 class="section-heading" id="archiveTitle">Event archive</h2>' +
        '<p class="card__subtitle" id="archiveHint"></p>' +
      '</div><div class="event-control-actions">' +
        (event.archived ? '<button type="button" class="btn btn--secondary btn--sm btn--destructive" id="removeArchivedEvent">Delete event</button>' : '') +
        '<button type="button" class="btn btn--secondary btn--sm" id="archiveEvent">' +
        (event.archived ? 'Restore event' : 'Archive event') + '</button></div></div></section>';
  }

  function draftDeletionControls(event) {
    if (event.reviewStatus !== 'draft' || event.reviewId !== '' || event.attendance.registered) return '';
    return '<section class="card event-control-card" aria-labelledby="deleteDraftTitle">' +
      '<div class="card__header"><div class="card__title-group">' +
        '<h2 class="section-heading" id="deleteDraftTitle">Delete this draft</h2>' +
        '<p class="card__subtitle">Permanently removes this event, its tasks, and its requirements.</p>' +
      '</div><button type="button" class="btn btn--secondary btn--sm" id="deleteDraft">Delete draft</button></div></section>';
  }

  function detailsPanel(event) {
    var p = store.getProgress(event.id);
    var organizer = store.isEventOrganizer(event.id, EP.account.getCurrentUserSync()?.id);
    var requirements = store.getRequirementsForEvent(event.id);
    return '' +
      '<div class="panel-grid">' +
        '<section class="card anim-item">' +
          '<span class="section-mini-title">Overview</span>' +
          '<h2 class="section-heading">' + ui.escapeHtml(event.title) + '</h2>' +
          '<p class="muted">' + ui.escapeHtml(event.description || 'No description provided.') + '</p>' +
          '<div class="info-list" style="margin-top:18px;">' +
            row('Category', event.category) + row('Date', ui.formatLongDate(event.date)) +
            row('Time', ui.formatTime(event.startTime) + ' – ' + ui.formatTime(event.endTime)) +
            row('Venue', event.venue || 'Venue TBA') +
             row('Expected attendees', event.attendees ?? 'Not specified') +
             row('Registered attendees', event.attendance.registered) +
          '</div>' +
        '</section>' +
        '<section class="card anim-item">' +
          '<span class="section-mini-title">Planning</span>' +
          '<h2 class="section-heading">Event details</h2>' +
          '<div class="info-list">' +
            row('Status', event.status || 'Planning') +
            row('Budget', store.formatCurrency(event.budgetCents)) +
             row('Organizer', event.organizer) +
            row('Requirements', p.doneRequirements + ' of ' + p.totalRequirements + ' complete') +
            row('Tasks', p.completedTasks + ' of ' + p.totalTasks + ' complete') +
          '</div>' +
          '<div style="margin-top:22px;">' +
            '<div class="meta-row"><span><strong>Event progress</strong></span><span class="tabular-nums">' + p.overall + '%</span></div>' +
            '<div class="progress-track" style="margin-top:10px;"><div class="progress-fill" style="width:' + p.overall + '%"></div></div>' +
          '</div>' +
          requirements.map(function (item) {
            return '<label><input type="checkbox" data-requirement="' + ui.escapeHtml(item.id) + '"' +
              (item.done ? ' checked' : '') + (organizer && !event.archived ? '' : ' disabled') + '> ' + ui.escapeHtml(item.name) + '</label>';
          }).join('<br>') +
        '</section>' +
       '</div>' + (organizer && !event.archived ? (EP.components.eventReview?.render(event) || '') + registrationControls(event) : '') +
        (organizer ? archiveControls(event) + draftDeletionControls(event) : '');
  }

  function notFoundHtml(id) {
    return '<div class="empty-state" style="min-height:420px;">' + ui.icon('calendar-x') +
      '<strong>Event not found</strong>' +
      '<p>The event "' + ui.escapeHtml(id || '') + '" is not available to this account.</p>' +
      '<a class="btn btn--primary btn--sm" href="' + ui.escapeHtml(EP.urls.events) + '">Back to Events</a>' +
      '</div>';
  }

  function checkerLock(event, checkerConfirmed) {
    if (!store.isEventOrganizer(event.id, EP.account.getCurrentUserSync()?.id)) {
      return 'Only the event organizer can manage attendance.';
    }
    if (!event.hasApproval) return 'Checker opens at the scheduled start after campus approval.';
    if (!event.hasStarted && !checkerConfirmed) {
      return 'Checker opens ' + EP.eventCountdown.formatCampusTime(event.startTimestamp) + '.';
    }
    return '';
  }

  function panelHtml(event, tab, checkerConfirmed) {
    if (tab === 'planner') {
      var locked = checkerLock(event, checkerConfirmed);
      if (locked) return '<section class="card"><h2 class="section-heading">Checker is locked</h2><p class="muted">' + ui.escapeHtml(locked) + '</p></section>';
    }
    if (tab === 'planner' && EP.components.planner) return EP.components.planner.render(event);
    if (tab === 'tasks' && EP.components.tasks) return EP.components.tasks.render(event);
    if (tab === 'reports' && EP.components.reports) return EP.components.reports.render(event);
    return detailsPanel(event);
  }

  function hydrateHead(root, event) {
    var p = store.getProgress(event.id);
    var title = root.querySelector('#workspaceTitle');
    if (title) title.textContent = event.title;
    var meta = root.querySelector('#workspaceMeta');
    if (meta) {
      var time = ui.formatTime(event.startTime);
      if (event.endTime) time += ' – ' + ui.formatTime(event.endTime);
      meta.innerHTML = '' +
        '<span>' + ui.icon('calendar') + ui.escapeHtml(ui.formatLongDate(event.date)) + '</span>' +
        '<span>' + ui.icon('clock') + ui.escapeHtml(time + ' ' + EP.eventCountdown.zoneLabel) + '</span>' +
        (event.hasApproval && !event.archived ? '<span class="badge badge--quiet tabular-nums" data-event-start="' +
          ui.escapeHtml(event.startTimestamp) + '" hidden></span>' : '') +
        '<span>' + ui.icon('map-pin') + ui.escapeHtml(event.venue || 'Venue TBA') + '</span>' +
        '<span>' + ui.icon('tag') + ui.escapeHtml(event.category || 'Other') + '</span>' +
        (event.approvedAt != null ? '<span class="meta-text" data-event-approved="' + ui.escapeHtml(event.approvedAt) + '" hidden></span>' : '');
      EP.eventCountdown.update();
    }
    var status = root.querySelector('#workspaceStatus');
    if (status) status.innerHTML = statusBadge(event);
    var back = root.querySelector('#workspaceBack');
    back.href = EP.urls.events + (event.archived ? '?view=archived' : '');
    back.querySelector('span').textContent = event.archived ? 'Back to Archived' : 'Back to Events';
    root.querySelector('#workspaceArchiveNote').hidden = !event.archived;
    var progress = root.querySelector('#workspaceProgress');
    if (progress) progress.innerHTML = '' +
      '<div class="meta-row"><span><strong>Planning progress</strong></span><span class="tabular-nums">' + p.overall + '% · ' + p.completedTasks + '/' + p.totalTasks + ' tasks done</span></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + p.overall + '%"></div></div>';
  }

  function wireArchiveControl(root, event) {
    var button = root.querySelector('#archiveEvent');
    if (!button) return;
    var hint = root.querySelector('#archiveHint');

    hint.textContent = event.archived ? 'Restore this event to make corrections. Registration stays closed.' :
      'Finished events are archived automatically. You can archive this event early to close registration and stop check-ins.';
    button.addEventListener('click', async function () {
      var archive = !event.archived;
      if (archive && !global.confirm('Archive this event and stop registration and check-ins? Your team can still view its records and reports.')) return;
      button.disabled = true;
      try {
        await store.setArchived(event.id, archive);
        root.querySelector('#archiveEvent')?.focus();
        ui.toast(archive ? 'Event archived' : 'Event restored');
      } catch (error) {
        button.disabled = false;
        ui.toast(error.message, 'warning');
      }
    });
  }

  function wirePanel(root, event, tab, refresh) {
    if (tab === 'planner' && !event.archived && root.querySelector('.checker-layout')) EP.components.planner.init(root, event);
    if (tab === 'tasks' && EP.components.tasks) EP.components.tasks.init(root.querySelector('#tasksPanel'), event, refresh);
    var review = root.querySelector('#eventReview');
    if (review) EP.components.eventReview.init(review, event);
    var registrationButton = root.querySelector('[data-registration-open]');
    if (registrationButton) {
      registrationButton.addEventListener('click', async function () {
        registrationButton.disabled = true;
        var open = registrationButton.dataset.registrationOpen === 'true';
        try {
          await store.setRegistrationOpen(event.id, open);
          ui.toast(open ? 'Registration opened' : 'Registration closed');
        } catch (error) {
          registrationButton.disabled = false;
          ui.toast(error.message, 'warning');
        }
      });
    }
    root.querySelectorAll('[data-requirement]').forEach(function (checkbox) {
      if (checkbox.disabled) return;
      checkbox.addEventListener('change', async function () {
        checkbox.disabled = true;
        try {
          await store.toggleRequirement(checkbox.dataset.requirement);
        } catch (error) {
          checkbox.checked = !checkbox.checked;
          checkbox.disabled = false;
          ui.toast(error.message, 'warning');
        }
      });
    });
    wireArchiveControl(root, event);
    var removeButton = root.querySelector('#removeArchivedEvent');
    if (removeButton) {
      removeButton.addEventListener('click', async function () {
        if (!global.confirm('Remove "' + event.title + '" from your archive? Campus Admin will still have its records for reporting. This cannot be undone by the organizer.')) return;
        removeButton.disabled = true;
        try {
          await store.removeArchived(event.id, event.title);
          global.location.replace(EP.urls.events + '?view=archived');
        } catch (error) {
          removeButton.disabled = false;
          ui.toast(error.message, 'warning');
        }
      });
    }
    var deleteButton = root.querySelector('#deleteDraft');
    if (deleteButton) {
      deleteButton.addEventListener('click', async function () {
        if (!global.confirm('Permanently delete "' + event.title + '" and its tasks and requirements? This cannot be undone.')) return;
        deleteButton.disabled = true;
        try {
          await store.deleteDraft(event.id);
          global.location.replace(EP.urls.events + (event.archived ? '?view=archived' : ''));
        } catch (error) {
          deleteButton.disabled = false;
          ui.toast(error.message, 'warning');
        }
      });
    }
    if (tab === 'reports' && EP.components.reports) EP.components.reports.init(root);
    if (EP.animations) EP.animations.reveal(root);
    if (EP.ui) EP.ui.hydrateIcons(root);
  }

  function init(root, route) {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    if (!root) return;
    var event = store.getEvent(route.eventId);
    if (!event) {
      root.innerHTML = notFoundHtml(route.eventId);
      return;
    }
    var tab = TABS.indexOf(route.tab) >= 0 ? route.tab : 'details';
    var checkerTab = root.querySelector('#checkerTab');
    var availability = root.querySelector('#checkerAvailability');
    var checkerConfirmed = false;
    var checkingStart = false;

    function updateChecker(announce) {
      var locked = checkerLock(event, checkerConfirmed);
      if (locked) checkerTab.setAttribute('aria-disabled', 'true');
      else checkerTab.removeAttribute('aria-disabled');
      availability.textContent = locked || (announce ? 'Checker is now open.' : '');
      availability.hidden = !availability.textContent;
    }

    async function confirmStart() {
      if (checkingStart || checkerConfirmed || event.hasStarted || !event.hasApproval ||
          !root.contains(checkerTab) || !store.isEventOrganizer(event.id, EP.account.getCurrentUserSync()?.id) ||
          event.startTimestamp * 1000 > EP.eventCountdown.now()) return;
      checkingStart = true;
      try {
        var response = await global.fetch(EP.workspaceUrl + '/' + encodeURIComponent(event.id) + '/checker', { cache: 'no-store' });
        if (response.status === 401 || response.status === 404) return;
        if (!response.ok || !(await response.json()).open) {
          global.setTimeout(confirmStart, 2000);
          return;
        }
        checkerConfirmed = true;
        updateChecker(true);
        if (tab === 'planner') global.location.reload();
      } catch (error) {
        global.setTimeout(confirmStart, 5000);
      } finally {
        checkingStart = false;
      }
    }

    checkerTab.addEventListener('click', function (e) {
      if (checkerLock(event, checkerConfirmed)) e.preventDefault();
    });
    document.addEventListener('event-countdown-ended', confirmStart);

    function refresh(announceChecker) {
      var updated = store.getEvent(event.id);
      if (!updated) return;
      event = updated;
      hydrateHead(root, event);
      updateChecker(announceChecker === true);
      var panel = root.querySelector('#workspacePanel');
      if (panel) {
        if (tab === 'planner' && EP.components.planner && EP.components.planner.destroy) EP.components.planner.destroy();
        panel.innerHTML = panelHtml(event, tab, checkerConfirmed);
        wirePanel(root, event, tab, refresh);
      }
      confirmStart();
    }

    hydrateHead(root, event);
    updateChecker(false);
    var panel = root.querySelector('#workspacePanel');
    if (panel) panel.innerHTML = panelHtml(event, tab, checkerConfirmed);
    wirePanel(root, event, tab, refresh);
    confirmStart();
    var anchor = global.location.hash.slice(1);
    if (anchor === 'eventReview' || /^task-[1-9]\d*$/.test(anchor)) {
      var target = document.getElementById(anchor);
      if (target) {
        var focusTarget = anchor === 'eventReview' ? target.querySelector('h2') : target;
        focusTarget.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      }
    }

    unsubscribe = store.subscribe(function () {
      if (!store.getEvent(event.id)) {
        root.innerHTML = notFoundHtml(route.eventId);
        return;
      }
      refresh();
    });
  }

  EP.pages = EP.pages || {};
  EP.pages.eventWorkspace = { init: init };
})(window);
