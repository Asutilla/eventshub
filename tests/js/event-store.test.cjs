const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const empty = { events: [], tasks: [], requirements: [], members: [], registrations: [], checkIns: [] };
function open(state = empty, save) {
  const user = { id: 'db-user-1' };
  const context = {
    EP: { workspace: state, workspaceUrl: '/workspace', accountConfig: { csrfName: 'token' },
      account: { getCurrentUserSync: () => user } },
    fetch: async (url, options) => {
      if (url.endsWith('/token')) return { ok: true, json: async () => ({ userId: user.id, csrf: 'session-token' }) };
      const data = save(url, JSON.parse(options.body));
      return { ok: !data.error, json: async () => data };
    }
  };
  Object.defineProperty(context, 'localStorage', { get() { throw new Error('Must not access browser event data'); } });
  context.window = context;
  vm.runInNewContext(fs.readFileSync('public/js/workspace-options.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('public/js/event-store.js', 'utf8'), context);
  return context.EP.store;
}

test('starts empty and does not use the browser or demo events', () => {
  assert.equal(open().getEvents().length, 0);
});

test('public listings do not grant access to an event workspace', () => {
  const date = '2027-01-15';
  const owned = { id: '1', title: 'My event', date, createdByUserId: 'db-user-1' };
  const store = open({
    ...empty,
    events: [owned],
    publicEvents: [{ id: '1', title: 'My event', date }, { id: '2', title: 'Public meetup', date }]
  });
  assert.deepEqual(Array.from(store.getListedEvents(), event => event.id), ['1', '2']);
  assert.equal(store.getEvent('1'), owned);
  assert.equal(store.getEvent('2'), null);
  assert.equal(store.getEventRole('2', 'db-user-1'), '');
});

test('publishes only confirmed server records, with assignments, requirement progress and per-event attendance', async () => {
  const event = { id: '1', date: '2026-12-01', budgetCents: 10000, createdByUserId: 'db-user-1' };
  const state = { ...empty, events: [event], tasks: [{ id: '1', eventId: '1', status: 'Todo', budgetCents: 4500, assigneeIds: ['db-user-2'] }],
    requirements: [{ id: '2', eventId: '1', done: true }], registrations: [{ id: '3', eventId: '1', token: 'abc', name: 'Jo' }],
    checkIns: [{ id: '3', eventId: '1', registrationId: '3' }] };
  const store = open(empty, (url, data) => {
    assert.equal(url, '/workspace/create');
    assert.equal(data.requestKey, 'draft');
    assert.equal(data.token, 'session-token');
    return { id: '1', state };
  });
  let notifications = 0;
  store.subscribe(() => notifications++);
  assert.equal(await store.addEvent(event, [], [], 'draft'), event);
  assert.equal(notifications, 1);
  assert.equal(store.getEventRole('1', 'db-user-2'), 'collaborator');
  assert.equal(store.getBudgetSummary('1').remainingCents, 5500);
  assert.equal(store.getProgress('1').overall, 50);
  assert.equal(store.findRegistrationByToken('abc').id, '3');
  assert.equal(store.getCheckInsForEvent('2').length, 0);
});

test('a rejected save leaves the confirmed workspace untouched', async () => {
  const store = open(empty, () => ({ error: 'Invalid assignee' }));
  await assert.rejects(store.addEvent({}, [], [], 'retry'), /Invalid assignee/);
  assert.equal(store.getEvents().length, 0);
});

test('removing an archived event waits for server confirmation before hiding it', async () => {
  const event = { id: '7', title: 'Past event', archived: true, createdByUserId: 'db-user-1' };
  const state = { ...empty, events: [event], publicEvents: [] };
  const store = open(state, (url, data) => {
    assert.equal(url, '/workspace/7/remove-archived');
    assert.equal(data.token, 'session-token');
    assert.equal(data.confirmedTitle, 'Past event');
    assert.equal(store.getEvent('7'), event);
    return { id: '7', state: { ...empty, publicEvents: [] } };
  });
  assert.equal(await store.removeArchived('7', 'Past event'), '7');
  assert.equal(store.getEvent('7'), null);
});

test('Checker applies a confirmed record and catches up concurrent changes for the selected event', async () => {
  const first = { id: '11', eventId: '1', name: 'Jo' };
  const next = { id: '12', eventId: '1', name: 'Sam' };
  const other = { id: '21', eventId: '2', name: 'Lee' };
  const state = { ...empty, events: [{ id: '1' }, { id: '2' }], registrations: [first, other] };
  const checkIn = { id: first.id, eventId: '1', registrationId: first.id, method: 'qr' };
  const store = open(state, (url, data) => {
    assert.equal(data.knownRegistered, 1);
    if (url.endsWith('/check-in')) {
      assert.equal(data.knownCheckedIn, 0);
      return { id: first.id, rosterChange: { replace: false, registrations: [first], checkIns: [checkIn],
        attendance: { registered: 1, total: 1, qr: 1, byName: 0 } } };
    }
    assert.equal(data.knownCheckedIn, 1);
    const concurrent = { id: '13', eventId: '1', name: 'Robin' };
    return { id: next.id, rosterChange: { replace: true, registrations: [first, next, concurrent], checkIns: [checkIn],
      attendance: { registered: 3, total: 1, qr: 1, byName: 0 } } };
  });
  await store.checkInAttendee(first.id, 'qr', '1');
  assert.equal(store.getCheckInsForEvent('1').length, 1);
  assert.equal(store.getRegistrationsForEvent('1').length, 1);
  assert.equal((await store.addRegistration('1', 'Sam')).id, next.id);
  assert.equal(store.getEvent('1').attendance.registered, 3);
  assert.equal(store.getRegistrationsForEvent('1').length, 3);
  assert.equal(store.getCheckInsForEvent('1').length, 1);
  assert.equal(store.getRegistration(other.id), other);
});

test('brand views and page titles use EventsHub', () => {
  const files = ['app/Controllers/Site.php', 'app/Views/layouts/main.php', 'app/Views/components/navbar.php',
    'app/Views/components/footer.php', 'app/Views/pages/about.php', 'app/Views/pages/index.php'];
  const joined = files.map(file => fs.readFileSync(file, 'utf8')).join('\n');
  assert.match(joined, /EventsHub/);
  assert.doesNotMatch(joined, /Event Planner/i);
});
