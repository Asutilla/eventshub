/* ==========================================================================
   Shared frontend store — one source of truth for every page.
   Persists to LocalStorage; falls back safely on missing/corrupt data.
   No network, no backend, no database.
   ========================================================================== */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'ep.state.v1';
  var MD = global.EP && global.EP.MOCK_DATA ? global.EP.MOCK_DATA : { events: [], tasks: [], requirements: [], team: [] };
  var listeners = [];
  var saveError = false;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isArray(value) {
    return Object.prototype.toString.call(value) === '[object Array]';
  }

  function normalizeTaskStatus(status) {
    return status === 'Completed' ? 'Completed' : 'Todo';
  }

  function validRecord(item, key) {
    return item && typeof item === 'object' && typeof item.id === 'string' && item.id &&
      (key === 'events' ? typeof item.date === 'string' :
        key === 'tasks' ? typeof item.eventId === 'string' : typeof item.eventId === 'string');
  }

  function defaults() {
    return {
      version: 1,
      events: clone(MD.events || []),
      tasks: clone(MD.tasks || []),
      requirements: clone(MD.requirements || []),
      registrations: [],
      checkIns: []
    };
  }

  function load() {
    var fresh = defaults();
    var raw;
    try {
      raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
    } catch (err) {
      return fresh;
    }
    if (!raw) return fresh;
    try {
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return fresh;
      var result = { version: 1, events: fresh.events, tasks: fresh.tasks, requirements: fresh.requirements, registrations: [], checkIns: [] };
      ['events', 'tasks', 'requirements', 'registrations', 'checkIns'].forEach(function (key) {
        if (isArray(saved[key]) && saved[key].every(function (item) { return validRecord(item, key); })) {
          result[key] = saved[key];
        }
      });
      result.tasks.forEach(function (task) { task.status = normalizeTaskStatus(task.status); });
      return result;
    } catch (err) {
      return fresh;
    }
  }

  var state = load();

  function persist() {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveError = false;
    } catch (err) {
      // Memory state still works; the draft/current session is never lost.
      saveError = true;
    }
  }

  function notify() {
    listeners.slice().forEach(function (fn) {
      try { fn(state); } catch (err) { /* listener errors must not break the app */ }
    });
  }

  function commit() {
    persist();
    notify();
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function byDate(a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) ||
      String(a.startTime || '').localeCompare(String(b.startTime || ''));
  }

  var store = {
    STORAGE_KEY: STORAGE_KEY,

    getState: function () { return state; },
    hadSaveError: function () { return saveError; },

    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () {
        var i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      };
    },

    getEvents: function () { return state.events.slice().sort(byDate); },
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
      return state.events.filter(function (e) { return String(e.date) >= today; }).sort(byDate);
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
    addRegistration: function (eventId, name) {
      var cleanName = String(name || '').trim();
      if (!store.getEvent(eventId) || !cleanName) return null;
      var record = { id: uid('reg'), eventId: eventId, name: cleanName, token: uid('ehattendee') };
      state.registrations.push(record);
      commit();
      return record;
    },
    checkInAttendee: function (registrationId, method) {
      var registration = store.getRegistration(registrationId);
      if (!registration || state.checkIns.some(function (c) { return c.registrationId === registrationId; })) return null;
      var record = {
        id: uid('checkin'), eventId: registration.eventId, registrationId: registrationId,
        checkedInAt: new Date().toISOString(), method: method === 'qr' ? 'qr' : 'search'
      };
      state.checkIns.push(record);
      commit();
      return record;
    },
    getTeam: function () { return clone(MD.team || []); },
    getAssignableUsers: function () {
      return global.EP && global.EP.account && typeof global.EP.account.getUsers === 'function'
        ? global.EP.account.getUsers()
        : [];
    },
    getMember: function (id) {
      var users = global.EP && global.EP.account && typeof global.EP.account.getUsers === 'function'
        ? global.EP.account.getUsers() : [];
      var user = users.find(function (member) { return member.id === id; });
      if (user) return user;
      return (MD.team || []).find(function (m) { return m.id === id; }) || null;
    },
    getVenues: function () { return clone(MD.venues || []); },
    getCategories: function () { return clone(MD.categories || []); },
    getStatuses: function () { return clone(MD.statuses || []); },
    getTaskStatuses: function () { return clone(MD.taskStatuses || []); },

    addEvent: function (event, tasks, requirements) {
      var record = Object.assign({}, event, { id: event.id || uid('evt'), createdAt: new Date().toISOString() });
      state.events.push(record);
      (tasks || []).forEach(function (task) {
        var savedTask = Object.assign({}, task, { id: task.id || uid('task'), eventId: record.id });
        if (!isArray(savedTask.assigneeIds)) savedTask.assigneeIds = savedTask.assigneeId ? [savedTask.assigneeId] : [];
        if (savedTask.budgetCents == null) savedTask.budgetCents = 0;
        if (savedTask.instructions == null) savedTask.instructions = '';
        savedTask.status = normalizeTaskStatus(savedTask.status);
        state.tasks.push(savedTask);
      });
      (requirements || []).forEach(function (req) {
        state.requirements.push(Object.assign({}, req, { id: req.id || uid('req'), eventId: record.id }));
      });
      commit();
      return record;
    },

    updateEvent: function (id, patch) {
      var event = store.getEvent(id);
      if (!event) return null;
      Object.assign(event, patch || {});
      commit();
      return event;
    },

    addTask: function (task, actorUserId) {
      var record = Object.assign({}, task, { id: task.id || uid('task') });
      if (!isArray(record.assigneeIds)) record.assigneeIds = record.assigneeId ? [record.assigneeId] : [];
      record.status = normalizeTaskStatus(record.status);
      if (!store.isEventOrganizer(record.eventId, actorUserId)) return null;
      record.budgetCents = Math.max(0, Number(record.budgetCents) || 0);
      if (record.instructions == null) record.instructions = '';
      if (!record.eventId || !record.title) return null;
      state.tasks.push(record);
      commit();
      return record;
    },
    updateTask: function (id, patch, actorUserId) {
      var task = store.getTask(id);
      if (!task) return null;
      if (!store.isEventOrganizer(task.eventId, actorUserId)) return null;
      Object.assign(task, patch || {});
      task.status = normalizeTaskStatus(task.status);
      task.budgetCents = Math.max(0, Number(task.budgetCents) || 0);
      if (!isArray(task.assigneeIds)) task.assigneeIds = task.assigneeId ? [task.assigneeId] : [];
      commit();
      return task;
    },
    deleteTask: function (id, actorUserId) {
      var task = store.getTask(id);
      if (!task || !store.isEventOrganizer(task.eventId, actorUserId)) return false;
      var i = state.tasks.findIndex(function (t) { return t.id === id; });
      if (i < 0) return false;
      state.tasks.splice(i, 1);
      commit();
      return true;
    },
    toggleTaskStatus: function (id, actorUserId) {
      var task = store.getTask(id);
      if (!task || !store.canChangeTaskStatus(id, actorUserId)) return null;
      var next = task.status === 'Completed' ? 'Todo' : 'Completed';
      return store.updateTask(id, { status: next }, actorUserId);
    },

    toggleRequirement: function (id) {
      var req = store.getRequirement(id);
      if (!req) return null;
      return store.updateRequirement(id, { done: !req.done });
    },
    updateRequirement: function (id, patch) {
      var req = store.getRequirement(id);
      if (!req) return null;
      Object.assign(req, patch || {});
      commit();
      return req;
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
