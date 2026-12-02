/* ==========================================================================
   Shared frontend store — one source of truth for every page.
   Reads a server snapshot; changes are published only after MySQL commits.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP;
  var MD = EP.options;
  var listeners = [];
  var state = EP.workspace;
  var saving = false;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isArray(value) {
    return Object.prototype.toString.call(value) === '[object Array]';
  }

  function notify() {
    listeners.slice().forEach(function (fn) {
      try { fn(state); } catch (err) { /* listener errors must not break the app */ }
    });
  }

  async function request(url, fields, action) {
    // Fetch the current token on each attempt (including after a lost response).
    var token = await global.fetch(EP.workspaceUrl + '/token', { cache: 'no-store' });
    if (!token.ok) throw new Error('Could not connect. Please try again.');
    var session = await token.json();
    if (!session.userId || session.userId !== EP.account.getCurrentUserSync()?.id) {
      throw new Error('Your session has changed. Sign in again before ' + action + '.');
    }
    var config = EP.accountConfig;
    config.csrf = session.csrf;
    var body = Object.assign({}, fields, { [config.csrfName]: session.csrf });
    var response = await global.fetch(url, {
      method: 'POST', credentials: 'same-origin', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
    });
    var result = await response.json().catch(function () { return null; }) || {};
    // A slow assistant reply must not replace a token refreshed by a newer request.
    if (config.csrf === session.csrf && result.csrf) config.csrf = result.csrf;
    return { response: response, result: result };
  }

  async function write(path, fields, rosterEventId) {
    if (saving) throw new Error('A save is in progress.');
    saving = true;
    try {
      if (rosterEventId) {
        fields.knownRegistered = state.registrations.filter(function (row) { return row.eventId === rosterEventId; }).length;
        fields.knownCheckedIn = state.checkIns.filter(function (row) { return row.eventId === rosterEventId; }).length;
      }
      var { response, result } = await request(EP.workspaceUrl + '/' + path, fields, 'saving');
      if (!response.ok) throw new Error(result.error || 'Could not save. Please try again.');
      if (rosterEventId && result.rosterChange) {
        var change = result.rosterChange;
        ['registrations', 'checkIns'].forEach(function (key) {
          state[key] = state[key].filter(function (row) {
            return row.eventId !== rosterEventId || (!change.replace && row.id !== result.id);
          }).concat(change[key]);
        });
        store.getEvent(rosterEventId).attendance = change.attendance;
      } else if (result.state) {
        // Summary snapshots omit the private roster already loaded on the Checker page.
        var organizerId = EP.account.getCurrentUserSync()?.id;
        var owned = new Set(result.state.events.filter(function (event) {
          return event.createdByUserId === organizerId;
        }).map(function (event) { return event.id; }));
        ['registrations', 'checkIns'].forEach(function (key) {
          if (!result.state[key].length) result.state[key] = state[key].filter(function (row) { return owned.has(row.eventId); });
        });
        state = result.state;
      } else {
        throw new Error('Could not confirm the save. Please refresh the page.');
      }
      notify();
      return result.id;
    } finally {
      saving = false;
    }
  }

  function byDate(a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) ||
      String(a.startTime || '').localeCompare(String(b.startTime || ''));
  }

  var store = {
    getState: function () { return state; },

    askAboutEvent: async function (eventId, question, history) {
      var { response, result } = await request(EP.workspaceUrl + '/' + encodeURIComponent(eventId) + '/assistant', { question: question, history: history || [] }, 'asking a question');
      if (!response.ok || typeof result.answer !== 'string' || !Array.isArray(result.facts) || !Array.isArray(result.suggestions)) {
        throw new Error(result.error || 'Could not ask the assistant. Try again or use Quick answers.');
      }
      return result;
    },

    checkPlan: async function (eventId) {
      var { response, result } = await request(EP.workspaceUrl + '/' + encodeURIComponent(eventId) + '/plan-check', {}, 'checking your plan');
      if (!response.ok || !Array.isArray(result.suggestions)) {
        throw new Error(result.error || 'Could not check the plan. Please try again.');
      }
      return result;
    },

    draftEvent: async function (brief, fields) {
      global.dispatchEvent(new Event('ep:assistant-request'));
      var { response, result } = await request(EP.assistantConfig.url,
        Object.assign({ draftPlan: true, question: brief }, fields), 'planning an event');
      if (!response.ok || !result.draft?.event || !Array.isArray(result.draft.tasks)) {
        throw new Error(result.error || 'Could not prepare your draft. Try again or continue manually.');
      }
      return result.draft;
    },

    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () {
        var i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      };
    },

    getEvents: function () { return state.events.filter(function (event) { return !event.archived; }).sort(byDate); },
    getListedEvents: function () {
      var workspaceIds = new Set(state.events.map(function (event) { return event.id; }));
      var publicOnly = (state.publicEvents || []).filter(function (event) { return !workspaceIds.has(event.id); });
      return store.getEvents().concat(publicOnly).sort(byDate);
    },
    getEvent: function (id) {
      return state.events.find(function (e) { return e.id === id; }) || null;
    },
    getEventRole: function (eventId, userId) {
      if (!userId) return '';
      var event = store.getEvent(eventId);
      if (!event) return '';
      if (event.createdByUserId && event.createdByUserId === userId) return 'organizer';
      var assigned = store.getTasksForEvent(eventId).some(function (task) {
        return store.getTaskAssigneeIds(task).indexOf(userId) >= 0;
      });
      return assigned ? 'collaborator' : '';
    },
    isEventOrganizer: function (eventId, userId) {
      var event = store.getEvent(eventId);
      return !!(event && userId && event.createdByUserId && event.createdByUserId === userId);
    },
    canChangeTaskStatus: function (taskId, userId) {
      var task = store.getTask(taskId);
      return !!(task && store.isEventOrganizer(task.eventId, userId));
    },
    getBudgetSummary: function (eventId) {
      var event = store.getEvent(eventId);
      var total = event ? Math.max(0, Number(event.budgetCents) || 0) : 0;
      var allocated = store.getTasksForEvent(eventId).reduce(function (sum, task) {
        return sum + Math.max(0, Number(task.budgetCents) || 0);
      }, 0);
      var remaining = total - allocated;
      return {
        totalBudgetCents: total,
        allocatedCents: allocated,
        remainingCents: remaining,
        percent: total ? Math.round((allocated / total) * 100) : 0,
        overBudget: remaining < 0
      };
    },
    getUpcomingEvents: function (referenceDate) {
      var today = referenceDate || new Date().toISOString().slice(0, 10);
      return store.getListedEvents().filter(function (e) { return String(e.date) >= today; });
    },

    getAllTasks: function () { return state.tasks.slice(); },
    getTasksForEvent: function (eventId) {
      return state.tasks.filter(function (t) { return t.eventId === eventId; });
    },
    getTask: function (id) {
      return state.tasks.find(function (t) { return t.id === id; }) || null;
    },
    getTaskAssigneeIds: function (task) {
      if (!task) return [];
      if (isArray(task.assigneeIds)) return task.assigneeIds.filter(function (id) { return typeof id === 'string' && id; });
      return task.assigneeId ? [task.assigneeId] : [];
    },
    getAssignmentSummary: function (eventId) {
      var tasks = store.getTasksForEvent(eventId);
      var assignedTasks = tasks.filter(function (task) { return store.getTaskAssigneeIds(task).length > 0; });
      var members = [];
      assignedTasks.forEach(function (task) {
        store.getTaskAssigneeIds(task).forEach(function (id) { if (members.indexOf(id) < 0) members.push(id); });
      });
      return {
        responsibilities: tasks.length,
        assigned: assignedTasks.length,
        unassigned: tasks.length - assignedTasks.length,
        uniqueMembers: members.length
      };
    },

    getRequirementsForEvent: function (eventId) {
      return state.requirements.filter(function (r) { return r.eventId === eventId; });
    },
    getRequirement: function (id) {
      return state.requirements.find(function (r) { return r.id === id; }) || null;
    },
    getRegistrationsForEvent: function (eventId) {
      return state.registrations.filter(function (r) { return r.eventId === eventId; }).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    },
    getRegistration: function (id) {
      return state.registrations.find(function (r) { return r.id === id; }) || null;
    },
    findRegistrationByToken: function (token) {
      return state.registrations.find(function (r) { return r.token === String(token || ''); }) || null;
    },
    getCheckInsForEvent: function (eventId) {
      return state.checkIns.filter(function (c) { return c.eventId === eventId; }).slice().sort(function (a, b) { return String(b.checkedInAt).localeCompare(String(a.checkedInAt)); });
    },
    addRegistration: async function (eventId, name) {
      return store.getRegistration(await write(eventId + '/register', { name: name }, eventId));
    },
    lookupTicket: async function (eventId, token) {
      var { response, result } = await request(EP.workspaceUrl + '/' + encodeURIComponent(eventId) + '/checker/lookup',
        { token: token }, 'scanning a ticket');
      if (!response.ok || !Object.hasOwn(result, 'registration')) {
        throw new Error(result.error || 'Could not look up this ticket. Try again or search by name.');
      }
      return result.registration;
    },
    checkInAttendee: function (registrationId, method, eventId) {
      var id = eventId ?? store.getRegistration(registrationId).eventId;
      return write(encodeURIComponent(id) + '/check-in', { id: registrationId, method: method }, id);
    },
    getMember: function (id) {
      return state.members.find(function (member) { return member.id === id; }) || null;
    },
    getVenues: function () { return clone(MD.venues || []); },
    getCategories: function () { return clone(MD.categories || []); },
    getStatuses: function () { return clone(MD.statuses || []); },
    getTaskStatuses: function () { return clone(MD.taskStatuses || []); },

    addEvent: async function (event, tasks, requirements, requestKey, submitForReview) {
      var fields = { event: event, tasks: tasks, requirements: requirements, requestKey: requestKey };
      if (submitForReview) fields.submitForReview = true;
      var id = await write('create', fields);
      return store.getEvent(id);
    },

    addTask: async function (task) {
      return store.getTask(await write(task.eventId + '/add-task', task));
    },
    addPlanTask: async function (task, requirementId) {
      return store.getTask(await write(task.eventId + '/add-plan-task', Object.assign({ requirementId: requirementId }, task)));
    },
    confirmPlanCoverage: function (eventId, requirementId, taskId) {
      return write(eventId + '/confirm-plan-coverage', { requirementId: requirementId, taskId: taskId });
    },
    updateTask: async function (id, patch) {
      return store.getTask(await write(patch.eventId + '/edit-task', Object.assign({ id: id }, patch)));
    },
    deleteTask: function (id) {
      return write(store.getTask(id).eventId + '/delete-task', { id: id });
    },
    toggleTaskStatus: async function (id) {
      var task = store.getTask(id);
      var next = task.status === 'Completed' ? 'Todo' : 'Completed';
      return store.getTask(await write(task.eventId + '/task-status', { id: id, status: next }));
    },

    toggleRequirement: function (id) {
      var req = store.getRequirement(id);
      return write(req.eventId + '/requirement', { id: id, done: !req.done });
    },

    setRegistrationOpen: function (eventId, open) {
      return write(eventId + '/registration-status', { open: open });
    },

    saveEventDetails: function (eventId, reviewId, details) {
      return write(eventId + '/edit-details', Object.assign({ reviewId: reviewId }, details));
    },

    setReviewSubmitted: function (eventId, reviewId, submit) {
      return write(eventId + (submit ? '/submit-review' : '/withdraw-review'), { reviewId: reviewId });
    },

    setArchived: function (eventId, archived) {
      return write(eventId + '/archive-status', { archived: archived });
    },

    removeArchived: function (eventId, confirmedTitle) {
      return write(encodeURIComponent(eventId) + '/remove-archived', { confirmedTitle: confirmedTitle });
    },

    deleteDraft: function (eventId) {
      return write(encodeURIComponent(eventId) + '/delete-draft', {});
    },

    getProgress: function (eventId) {
      var tasks = store.getTasksForEvent(eventId);
      var reqs = store.getRequirementsForEvent(eventId);
      var doneTasks = tasks.filter(function (t) { return t.status === 'Completed'; }).length;
      var doneReqs = reqs.filter(function (r) { return r.done; }).length;
      var total = tasks.length + reqs.length;
      var done = doneTasks + doneReqs;
      return {
        totalTasks: tasks.length,
        completedTasks: doneTasks,
        todoTasks: tasks.filter(function (t) { return t.status !== 'Completed'; }).length,
        totalRequirements: reqs.length,
        doneRequirements: doneReqs,
        overall: total ? Math.round((done / total) * 100) : 0
      };
    },

    formatCurrency: function (cents) {
      var value = (Number(cents) || 0) / 100;
      try {
        return '₱' + new Intl.NumberFormat('en-PH', {
          minimumFractionDigits: Number(cents) % 100 ? 2 : 0,
          maximumFractionDigits: 2
        }).format(value);
      } catch (err) {
        return '₱' + value.toFixed(2);
      }
    },

    parseCurrencyToCents: function (text) {
      var cleaned = String(text || '').replace(/[^0-9.]/g, '');
      var parts = cleaned.split('.');
      var pesos = parseInt(parts[0] || '0', 10) || 0;
      var centString = (parts[1] || '').slice(0, 2).padEnd(2, '0');
      return pesos * 100 + (parseInt(centString, 10) || 0);
    }
  };

  global.EP = global.EP || {};
  global.EP.store = store;
})(window);
