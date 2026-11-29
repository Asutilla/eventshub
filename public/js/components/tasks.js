/* ==========================================================================
   Tasks tab — event-scoped task management with LocalStorage persistence.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;
  var store = EP.store;
  var filters = { query: '', status: 'all', priority: 'all' };
  var formOpen = false;
  var editingId = null;

  function reset() {
    filters = { query: '', status: 'all', priority: 'all' };
    formOpen = false;
    editingId = null;
  }

  function memberName(id) {
    var m = store.getMember(id);
    return m ? m.name : 'Unassigned';
  }

  function currentUser() {
    return EP.account && EP.account.getCurrentUserSync ? EP.account.getCurrentUserSync() : null;
  }

  function canManageStatus(event) {
    var user = currentUser();
    return !!(user && store.isEventOrganizer(event.id, user.id));
  }

  function memberNames(task) {
    var ids = store.getTaskAssigneeIds(task);
    return ids.length ? ids.map(memberName).join(', ') : 'Unassigned';
  }

  function filtered(event) {
    var q = filters.query.trim().toLowerCase();
    return store.getTasksForEvent(event.id).filter(function (t) {
      if (filters.status !== 'all' && t.status !== filters.status) return false;
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (!q) return true;
      return [t.title, t.description, memberNames(t), t.dueDate]
        .some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
    });
  }

  function statsHtml(event) {
    var p = store.getProgress(event.id);
    return '' +
      '<div class="stat-strip">' +
        '<div class="card stat-card anim-item"><span class="stat-card__label">Total tasks</span><span class="stat-card__value tabular-nums">' + p.totalTasks + '</span></div>' +
        '<div class="card stat-card anim-item"><span class="stat-card__label">Pending</span><span class="stat-card__value tabular-nums">' + p.pendingTasks + '</span></div>' +
        '<div class="card stat-card anim-item"><span class="stat-card__label">In progress</span><span class="stat-card__value tabular-nums">' + p.inProgressTasks + '</span></div>' +
        '<div class="card stat-card anim-item"><span class="stat-card__label">Completed</span><span class="stat-card__value tabular-nums">' + p.completedTasks + '</span></div>' +
      '</div>';
  }

  function formHtml(event) {
    if (!formOpen) return '';
    var task = editingId ? store.getTask(editingId) : null;
    var members = store.getAssignableUsers();
    if (task) {
      store.getTaskAssigneeIds(task).forEach(function (id) {
        if (!members.some(function (member) { return member.id === id; })) {
          var legacyMember = store.getMember(id);
          if (legacyMember) members.push(legacyMember);
        }
      });
    }
    var priorities = store.getPriorities();
    var statuses = store.getTaskStatuses();
    var statusEditable = canManageStatus(event);
    return '' +
      '<form class="card anim-item" id="taskForm" style="margin-bottom:18px;">' +
        '<div class="card__header" style="margin-bottom:16px;"><h2 class="section-heading">' + (task ? 'Edit task' : 'Add a task') + '</h2>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-action="task-form-cancel">Cancel</button></div>' +
        '<div class="form-grid">' +
          '<div class="field field--full"><label for="taskTitle">Task title</label><input id="taskTitle" name="title" required value="' + ui.escapeHtml(task ? task.title : '') + '" placeholder="e.g. Confirm venue booking"></div>' +
          '<div class="field field--full"><label for="taskDesc">Description</label><textarea id="taskDesc" name="description" placeholder="What needs to be done?">' + ui.escapeHtml(task ? task.description : '') + '</textarea></div>' +
          '<div class="field field--full"><span class="field-label">Assigned members</span><div class="member-checklist">' +
            members.map(function (m) { return '<label><input type="checkbox" name="assigneeIds" value="' + ui.escapeHtml(m.id) + '"' + (task && store.getTaskAssigneeIds(task).indexOf(m.id) >= 0 ? ' checked' : '') + '><span>' + ui.escapeHtml(m.name) + '</span></label>'; }).join('') +
          '</div></div>' +
          '<div class="field"><label for="taskDue">Deadline</label><input type="date" id="taskDue" name="dueDate" value="' + ui.escapeHtml(task ? task.dueDate : event.date) + '"></div>' +
          '<div class="field"><label for="taskPriority">Priority</label><select id="taskPriority" name="priority">' +
            priorities.map(function (p) { return '<option value="' + ui.escapeHtml(p) + '"' + (task && task.priority === p ? ' selected' : '') + '>' + ui.escapeHtml(p) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label for="taskStatus">Status</label><select id="taskStatus" name="status"' + (statusEditable ? '' : ' disabled aria-describedby="taskStatusHelp"') + '>' +
            statuses.map(function (s) { return '<option value="' + ui.escapeHtml(s) + '"' + ((task ? task.status === s : s === 'Pending') ? ' selected' : '') + '>' + ui.escapeHtml(s) + '</option>'; }).join('') +
          '</select></div>' +
          (statusEditable ? '' : '<p class="muted" id="taskStatusHelp">Only the event organizer can change task status.</p>') +
        '</div>' +
        '<div style="margin-top:16px; display:flex; gap:10px;"><button type="submit" class="btn btn--primary btn--sm">' + (task ? 'Save Changes' : 'Add Task') + '</button>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-action="task-form-cancel">Cancel</button></div>' +
      '</form>';
  }

  function taskCard(task) {
    var done = task.status === 'Completed';
    var event = store.getEvent(task.eventId);
    var statusEditable = event && canManageStatus(event);
    var priorityClass = task.priority === 'High' ? 'badge--warning' : task.priority === 'Medium' ? '' : 'badge--quiet';
    return '' +
      '<article class="card task-card' + (done ? ' is-done' : '') + '" data-task-row="' + ui.escapeHtml(task.id) + '">' +
        '<button type="button" class="task-card__check' + (done ? ' is-done' : '') + '" data-toggle-task="' + ui.escapeHtml(task.id) + '" aria-pressed="' + done + '" aria-label="' + (statusEditable ? 'Change status of ' + ui.escapeHtml(task.title) : 'Only the event organizer can change task status') + '"' + (statusEditable ? '' : ' disabled title="Only the event organizer can change task status"') + '>' + (done ? ui.icon('check') : '') + '</button>' +
        '<div>' +
          '<h3 class="task-card__title">' + ui.escapeHtml(task.title) + '</h3>' +
          '<p class="task-card__desc">' + ui.escapeHtml(task.description || 'No description provided.') + '</p>' +
          '<div class="task-card__meta">' +
            '<span>' + ui.icon('user') + ui.escapeHtml(memberNames(task)) + '</span>' +
            '<span>' + ui.icon('calendar-days') + ui.escapeHtml(ui.formatShortDate(task.dueDate)) + '</span>' +
            '<span class="badge ' + priorityClass + '">' + ui.escapeHtml(task.priority || 'Medium') + '</span>' +
            '<span class="badge' + (done ? ' badge--success' : '') + '">' + ui.escapeHtml(task.status || 'Pending') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="task-card__actions">' +
          '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-edit-task="' + ui.escapeHtml(task.id) + '" aria-label="Edit task">' + ui.icon('pencil') + '</button>' +
          '<button type="button" class="btn btn--ghost btn--sm btn--icon" data-delete-task="' + ui.escapeHtml(task.id) + '" aria-label="Delete task">' + ui.icon('trash-2') + '</button>' +
        '</div>' +
      '</article>';
  }

  function listHtml(event) {
    var list = filtered(event);
    if (!list.length) {
      return '<div class="empty-state">' + ui.icon('list-todo') + '<strong>No tasks match</strong><p>Try another filter or add a new task for this event.</p></div>';
    }
    return '<div class="task-list">' + list.map(taskCard).join('') + '</div>';
  }

  function render(event) {
    return '' +
      '<div class="workspace-panel" id="tasksPanel">' +
        statsHtml(event) +
        '<div class="toolbar">' +
          '<div class="search-field">' + ui.icon('search') + '<input type="search" id="taskSearch" placeholder="Search tasks…" value="' + ui.escapeHtml(filters.query) + '" aria-label="Search tasks"></div>' +
          '<select class="select-field" id="taskStatusFilter" aria-label="Filter tasks by status"><option value="all">All statuses</option>' +
            store.getTaskStatuses().map(function (s) { return '<option value="' + ui.escapeHtml(s) + '"' + (filters.status === s ? ' selected' : '') + '>' + ui.escapeHtml(s) + '</option>'; }).join('') + '</select>' +
          '<select class="select-field" id="taskPriorityFilter" aria-label="Filter tasks by priority"><option value="all">All priorities</option>' +
            store.getPriorities().map(function (p) { return '<option value="' + ui.escapeHtml(p) + '"' + (filters.priority === p ? ' selected' : '') + '>' + ui.escapeHtml(p) + '</option>'; }).join('') + '</select>' +
          '<button type="button" class="btn btn--primary btn--sm" data-action="task-form-open">' + ui.icon('plus') + '<span>Add Task</span></button>' +
        '</div>' +
        '<div id="taskFormSlot">' + formHtml(event) + '</div>' +
        '<div id="taskListWrap">' + listHtml(event) + '</div>' +
      '</div>';
  }

  function refreshList(root, event) {
    var wrap = root && root.querySelector('#taskListWrap');
    if (!wrap) return;
    wrap.innerHTML = listHtml(event);
    if (EP.ui) EP.ui.hydrateIcons(wrap);
  }

  function init(root, event, refresh) {
    if (!root) return;
    var search = root.querySelector('#taskSearch');
    if (search) search.addEventListener('input', function () { filters.query = search.value; refreshList(root, event); });
    var status = root.querySelector('#taskStatusFilter');
    if (status) status.addEventListener('change', function () { filters.status = status.value; refreshList(root, event); });
    var priority = root.querySelector('#taskPriorityFilter');
    if (priority) priority.addEventListener('change', function () { filters.priority = priority.value; refreshList(root, event); });

    root.addEventListener('click', function (e) {
      var action = e.target.closest('[data-action]');
      if (action) {
        var name = action.getAttribute('data-action');
        if (name === 'task-form-open') { formOpen = true; editingId = null; refresh(); return; }
        if (name === 'task-form-cancel') { formOpen = false; editingId = null; refresh(); return; }
      }
      var toggle = e.target.closest('[data-toggle-task]');
      if (toggle) {
        var user = currentUser();
        var t = store.toggleTaskStatus(toggle.getAttribute('data-toggle-task'), user && user.id);
        if (t) ui.toast('Task marked ' + t.status.toLowerCase(), null, 'task-status');
        return;
      }
      var edit = e.target.closest('[data-edit-task]');
      if (edit) { editingId = edit.getAttribute('data-edit-task'); formOpen = true; refresh(); return; }
      var del = e.target.closest('[data-delete-task]');
      if (del) {
        var task = store.getTask(del.getAttribute('data-delete-task'));
        if (task && global.confirm('Delete "' + task.title + '"? This cannot be undone.')) {
          store.deleteTask(task.id);
          ui.toast('Task deleted');
        }
      }
    });

    var form = root.querySelector('#taskForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var assigneeIds = data.getAll('assigneeIds').map(String);
      var payload = {
        eventId: event.id,
        title: String(data.get('title') || '').trim(),
        description: String(data.get('description') || '').trim(),
        assigneeId: assigneeIds[0] || '',
        assigneeIds: assigneeIds,
        dueDate: String(data.get('dueDate') || ''),
        priority: String(data.get('priority') || 'Medium')
      };
      if (canManageStatus(event)) payload.status = String(data.get('status') || 'Pending');
      if (!payload.title) { ui.toast('A task title is required', 'warning'); return; }
      if (editingId) {
        var user = currentUser();
        var previousTask = store.getTask(editingId);
        var statusChanged = previousTask && payload.status !== undefined && previousTask.status !== payload.status;
        var updated = store.updateTask(editingId, payload, user && user.id);
        if (!updated) { ui.toast('Only the event organizer can change task status', 'warning'); return; }
        if (statusChanged) ui.toast('Task marked ' + updated.status.toLowerCase(), null, 'task-status');
        else ui.toast('Task updated');
      }
      else {
        var creator = currentUser();
        var added = store.addTask(payload, creator && creator.id);
        if (!added) { ui.toast('Only the event organizer can choose a task status', 'warning'); return; }
        ui.toast('Task added');
      }
      editingId = null;
      formOpen = false;
      refresh();
    });
  }

  EP.components = EP.components || {};
  EP.components.tasks = { render: render, init: init, reset: reset };
})(window);
