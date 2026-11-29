const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadStore(seed = {}) {
  const values = new Map();
  if (seed.state) values.set('ep.state.v1', JSON.stringify(seed.state));
  const context = {
    Date, Math, Intl, JSON, Object, Array, String, Number, parseInt,
    localStorage: { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) },
    EP: { MOCK_DATA: { events: [], tasks: [], requirements: [], team: [
      { id: 'member-1', name: 'Alex Reyes' }, { id: 'member-2', name: 'Bianca Santos' }
    ], categories: [], statuses: [], taskStatuses: ['Todo', 'Completed'], priorities: ['Low', 'Medium', 'High'] } }
  };
  context.window = context;
  vm.runInNewContext(fs.readFileSync('public/js/event-store.js', 'utf8'), context);
  return { store: context.EP.store, values };
}

test('new event tasks persist multi-assignee, budget, and instruction fields', () => {
  const { store } = loadStore();
  const event = store.addEvent({ title: 'Expo', date: '2026-12-10' }, [
    { title: 'Decorations', assigneeIds: ['member-1', 'member-2'], budgetCents: 50000, instructions: 'Use school colors' }
  ], []);
  const task = store.getTasksForEvent(event.id)[0];
  assert.deepEqual(Array.from(store.getTaskAssigneeIds(task)), ['member-1', 'member-2']);
  assert.equal(task.budgetCents, 50000);
  assert.equal(task.instructions, 'Use school colors');
});

test('legacy single assignee is normalized and assignment counts distinguish tasks from members', () => {
  const { store } = loadStore({ state: {
    events: [], requirements: [],
    tasks: [
      { id: 'a', eventId: 'e', assigneeId: 'member-1', status: 'Pending' },
      { id: 'b', eventId: 'e', assigneeIds: ['member-1', 'member-2'], status: 'Pending' },
      { id: 'c', eventId: 'e', assigneeIds: [], status: 'Pending' }
    ]
  } });
  const summary = store.getAssignmentSummary('e');
  assert.deepEqual(Array.from(store.getTaskAssigneeIds(store.getTask('a'))), ['member-1']);
  assert.equal(summary.responsibilities, 3);
  assert.equal(summary.assigned, 2);
  assert.equal(summary.unassigned, 1);
  assert.equal(summary.uniqueMembers, 2);
});

test('brand views and page titles use EventsHub', () => {
  const files = [
    'app/Controllers/Site.php', 'app/Views/layouts/main.php', 'app/Views/components/navbar.php',
    'app/Views/components/footer.php', 'app/Views/pages/about.php', 'app/Views/pages/index.php'
  ];
  const joined = files.map(file => fs.readFileSync(file, 'utf8')).join('\n');
  assert.match(joined, /EventsHub/);
  assert.doesNotMatch(joined, /Event Planner/i);
});

test('registrations and confirmed check-ins persist per event and prevent duplicates', () => {
  const { store, values } = loadStore({ state: { events: [
    { id: 'event-a', title: 'Event A', date: '2026-12-01' }, { id: 'event-b', title: 'Event B', date: '2026-12-02' }
  ], tasks: [], requirements: [] } });
  const first = store.addRegistration('event-a', 'Jordan Lee');
  store.addRegistration('event-b', 'Jordan Lee');
  assert.equal(store.getRegistrationsForEvent('event-a').length, 1);
  assert.equal(store.findRegistrationByToken(first.token).eventId, 'event-a');
  const checkedIn = store.checkInAttendee(first.id, 'qr');
  assert.equal(checkedIn.method, 'qr');
  assert.equal(store.checkInAttendee(first.id, 'qr'), null);
  assert.equal(store.getCheckInsForEvent('event-a').length, 1);
  assert.equal(store.getCheckInsForEvent('event-b').length, 0);
  assert.ok(store.getCheckInsForEvent('event-a')[0].checkedInAt);
  const persisted = JSON.parse(values.get(store.STORAGE_KEY));
  assert.equal(persisted.registrations.length, 2);
  assert.equal(persisted.checkIns.length, 1);
});

test('registration rejects empty names and unknown QR tokens do not match', () => {
  const { store } = loadStore({ state: { events: [{ id: 'event-a', title: 'Event A', date: '2026-12-01' }], tasks: [], requirements: [] } });
  assert.equal(store.addRegistration('event-a', '  '), null);
  assert.equal(store.findRegistrationByToken('unknown-token'), null);
});

test('legacy Pending and In Progress tasks normalize to Todo when loaded', () => {
  const { store } = loadStore({ state: {
    events: [{ id: 'event-a', title: 'Event A', date: '2026-12-01', createdByUserId: 'organizer-1' }],
    tasks: [
      { id: 'pending-task', eventId: 'event-a', status: 'Pending' },
      { id: 'progress-task', eventId: 'event-a', status: 'In Progress' },
      { id: 'completed-task', eventId: 'event-a', status: 'Completed' }
    ], requirements: []
  } });
  assert.equal(store.getTask('pending-task').status, 'Todo');
  assert.equal(store.getTask('progress-task').status, 'Todo');
  assert.equal(store.getTask('completed-task').status, 'Completed');
  assert.deepEqual(Array.from(store.getTaskStatuses()), ['Todo', 'Completed']);
});

test('new event tasks default to Todo and organizer toggles status in two states', () => {
  const { store } = loadStore();
  const event = store.addEvent({ title: 'Expo', date: '2026-12-10', createdByUserId: 'organizer-1' }, [
    { title: 'Decorations', assigneeIds: ['member-1'] }
  ], []);
  const task = store.getTasksForEvent(event.id)[0];
  assert.equal(task.status, 'Todo');
  assert.equal(store.toggleTaskStatus(task.id, 'organizer-1').status, 'Completed');
  assert.equal(store.toggleTaskStatus(task.id, 'organizer-1').status, 'Todo');
  assert.equal(store.toggleTaskStatus(task.id, 'collaborator-1'), null);
});
