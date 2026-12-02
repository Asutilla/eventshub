const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadTasks(planActions = {}) {
  const event = { id: 'event-1', date: '2026-12-10', budgetCents: 100000 };
  const tasks = [
    { id: 'task-later', eventId: event.id, title: 'Book catering', description: 'Confirm headcount.', dueDate: '2026-12-05', status: 'Todo', assigneeIds: ['user-2'], budgetCents: 25000 },
    { id: 'task-earlier', eventId: event.id, title: 'Confirm venue', description: 'Check room access.', dueDate: '2026-12-01', status: 'Completed', assigneeIds: ['user-1'], budgetCents: 12000 },
    { id: 'task-undated', eventId: event.id, title: 'Prepare welcome desk', description: '', dueDate: '', status: 'Todo', assigneeIds: [], budgetCents: 0 }
  ];
  const members = { 'user-1': { id: 'user-1', name: 'Alex Reyes' }, 'user-2': { id: 'user-2', name: 'Bianca Santos' } };
  const store = {
    getBudgetSummary: () => ({ totalBudgetCents: 100000, allocatedCents: 37000, remainingCents: 63000, percent: 37, overBudget: false }),
    getProgress: () => ({ totalTasks: tasks.length, todoTasks: 2, completedTasks: 1 }),
    getTaskStatuses: () => ['Todo', 'Completed'],
    getTasksForEvent: id => tasks.filter(task => task.eventId === id),
    getTask: id => tasks.find(task => task.id === id) || null,
    getEvent: id => id === event.id ? event : null,
    getTaskAssigneeIds: task => task.assigneeIds || [],
    getMember: id => members[id] || null,
    formatCurrency: cents => '₱' + (Number(cents) / 100).toFixed(2),
    formatShortDate: value => value || 'No deadline',
    parseCurrencyToCents: () => 0,
    isEventOrganizer: (eventId, userId) => eventId === event.id && userId === 'user-1',
    ...planActions
  };
  const ui = {
    escapeHtml: value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])),
    icon: name => '<i data-icon="' + name + '"></i>',
    formatShortDate: value => value || 'No deadline',
    hydrateIcons() {},
    toast() {}
  };
  const context = {
    EP: { ui, store, components: { assigneePicker: { markup: () => '' } },
      account: { getCurrentUserSync: () => ({ id: 'user-1', name: 'Alex Reyes' }) } },
    document: { activeElement: null, getElementById: () => null },
    console, String, Number, Object, Array, Math, JSON, FormData: class {}, confirm: () => true
  };
  context.window = context;
  vm.runInNewContext(fs.readFileSync('public/js/components/tasks.js', 'utf8'), context);
  return { component: context.EP.components.tasks, event, tasks };
}

function makeRoot() {
  const listeners = {};
  const elements = {
    '#taskSearch': { value: '', addEventListener(name, handler) { this['on' + name] = handler; } },
    '#taskStatusFilter': { value: 'all', addEventListener(name, handler) { this['on' + name] = handler; } },
    '#taskTimelineWrap': { innerHTML: '' },
    '#taskListWrap': { innerHTML: '' }
  };
  return {
    elements,
    querySelector(selector) { return elements[selector] || null; },
    addEventListener(name, handler) { listeners[name] = handler; },
    contains() { return true; },
    dispatch(name, event) { return listeners[name](event); }
  };
}

test('task timeline sorts by deadline, puts undated tasks last, and marks completed tasks', () => {
  const { component, event } = loadTasks();
  component.reset();
  const html = component.render(event);
  assert.match(html, /id="taskTimelineWrap"/);
  const timeline = html.slice(html.indexOf('id="taskTimelineWrap"'), html.indexOf('id="taskFormSlot"'));
  const earliest = timeline.indexOf('data-task-milestone="task-earlier"');
  const later = timeline.indexOf('data-task-milestone="task-later"');
  const undated = timeline.indexOf('data-task-milestone="task-undated"');
  assert.ok(earliest >= 0 && earliest < later && later < undated);
  assert.match(timeline, /is-completed/);
  assert.match(html, /Selected task/);
  assert.match(html, /Confirm venue/);
});

test('selecting a timeline task updates selection and its detail summary', () => {
  const { component, event } = loadTasks();
  component.reset();
  const root = makeRoot();
  component.init(root, event, () => {});
  const selectedButton = { getAttribute: () => 'task-later' };
  root.dispatch('click', { target: { closest: selector => selector === '[data-task-milestone]' ? selectedButton : null } });
  assert.match(root.elements['#taskTimelineWrap'].innerHTML, /data-task-milestone="task-later"[^>]*aria-pressed="true"/);
  assert.match(root.elements['#taskTimelineWrap'].innerHTML, /Book catering/);
  assert.match(root.elements['#taskTimelineWrap'].innerHTML, /Confirm headcount\./);
});

test('search filters the timeline and task list together', () => {
  const { component, event } = loadTasks();
  component.reset();
  const root = makeRoot();
  component.init(root, event, () => {});
  root.elements['#taskSearch'].value = 'catering';
  root.elements['#taskSearch'].oninput();
  assert.match(root.elements['#taskTimelineWrap'].innerHTML, /Book catering/);
  assert.doesNotMatch(root.elements['#taskTimelineWrap'].innerHTML, /Confirm venue/);
  assert.match(root.elements['#taskListWrap'].innerHTML, /Book catering/);
  assert.doesNotMatch(root.elements['#taskListWrap'].innerHTML, /Confirm venue/);
});

test('status filters the timeline and task list together', () => {
  const { component, event } = loadTasks();
  component.reset();
  const root = makeRoot();
  component.init(root, event, () => {});
  root.elements['#taskStatusFilter'].value = 'Completed';
  root.elements['#taskStatusFilter'].onchange();
  assert.match(root.elements['#taskTimelineWrap'].innerHTML, /Confirm venue/);
  assert.doesNotMatch(root.elements['#taskTimelineWrap'].innerHTML, /Book catering/);
  assert.match(root.elements['#taskListWrap'].innerHTML, /Confirm venue/);
  assert.doesNotMatch(root.elements['#taskListWrap'].innerHTML, /Book catering/);
});

test('plan check opens an editable task without saving and can confirm an existing task instead', async () => {
  let confirmed;
  const { component, event } = loadTasks({
    checkPlan: async () => ({ suggestions: [{
      requirementId: '8', requirementName: 'Projector', existingTaskId: 'task-earlier',
      existingTaskTitle: 'Confirm venue', title: 'Test projector', description: 'Connect the laptop.',
      reason: 'The existing task might include setup.'
    }] }),
    confirmPlanCoverage: async (...args) => { confirmed = args; }
  });
  const root = makeRoot();
  const slot = root.elements['#taskPlanCheck'] = {
    dataset: { eventId: event.id }, isConnected: true, contains: () => false,
    querySelector: () => ({ focus() {} })
  };
  let html = component.render(event);
  component.init(root, event, () => { html = component.render(event); });
  const click = (selector, button) => root.dispatch('click', { target: { closest: value => value === selector ? button : null } });

  await click('[data-action]', { getAttribute: () => 'task-plan-check' });
  assert.match(slot.innerHTML, /Requirement: Projector/);
  assert.match(slot.innerHTML, /Confirm venue/);
  await click('[data-plan-add], [data-plan-covered]', { dataset: { planAdd: '8' } });
  assert.match(html, /name="title" required value="Test projector"/);
  assert.match(html, /name="dueDate" value=""/);
  assert.match(html, /name="requiredForRegistration" aria-describedby=/);
  assert.equal(confirmed, undefined);
  await click('[data-action]', { getAttribute: () => 'task-form-cancel' });

  await click('[data-plan-add], [data-plan-covered]', { dataset: { planCovered: '8' } });
  assert.deepEqual(confirmed, [event.id, '8', 'task-earlier']);
  assert.doesNotMatch(slot.innerHTML, /Test projector/);
  assert.doesNotMatch(component.render({ ...event, archived: true }), /Check my plan/);
});
