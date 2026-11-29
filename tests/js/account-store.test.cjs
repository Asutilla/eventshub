const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function openWorkspace({ user = null, fetch, storage } = {}) {
  const context = {
    EP: { accountConfig: { user, base: '/account/', csrfName: 'token', csrf: 'initial' } },
    URLSearchParams, fetch, localStorage: storage
  };
  context.window = context;
  vm.runInNewContext(fs.readFileSync('public/js/account-store.js', 'utf8'), context);
  return context.EP.account;
}

test('legacy accounts supply assignment labels but cannot sign a user in', () => {
  const values = new Map([
    ['eventshub.accounts.v1', '[{"id":"old","name":"Alex","passwordHash":"legacy"}]'],
    ['eventshub.session.v1', '{"userId":"old"}']
  ]);
  const account = openWorkspace({ storage: {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  } });
  assert.equal(account.getCurrentUserSync(), null);
  assert.equal(account.getUsers()[0].name, 'Alex');
  assert.deepEqual([...values.values()], ['[{"id":"old","name":"Alex"}]']);
});

test('uses authenticated server responses and the refreshed CSRF token even without local storage', async () => {
  const user = { id: 'db-user-1', name: 'Alex', email: 'alex@example.com' };
  const requests = [];
  const replies = [
    { ok: false, error: 'Incorrect password', csrf: 'retry' },
    { ok: true, user, csrf: 'signed-in' },
    { ok: true, user: null }
  ];
  const account = openWorkspace({ fetch: async (url, options) => {
    requests.push([url, options.method, options.body.get('token')]);
    const reply = replies.shift();
    return { ok: reply.ok, json: async () => reply };
  } });
  assert.equal((await account.login({ password: 'wrong' })).ok, false);
  assert.equal(await account.getCurrentUser(), null);
  assert.equal((await account.login({ password: 'correct' })).ok, true);
  assert.equal(account.getCurrentUserSync(), user);
  assert.equal((await account.signOut()).ok, true);
  assert.equal(account.getCurrentUserSync(), null);
  assert.deepEqual(requests, [
    ['/account/login', 'POST', 'initial'],
    ['/account/login', 'POST', 'retry'],
    ['/account/logout', 'POST', 'signed-in']
  ]);
});
