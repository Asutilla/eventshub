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

test('legacy browser records do not sign in a user or get overwritten', () => {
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
  assert.equal(values.size, 2);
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

test('keeps the current profile and server cooldown while a new address is pending', async () => {
  const current = { id: 'db-user-1', name: 'Alex', email: 'alex@example.com' };
  const verification = { id: 'challenge', email: 'new@example.com', retryAfter: 54, expiresIn: 114 };
  const confirmed = { ...current, email: verification.email };
  const replies = [
    { ok: false, error: 'Please wait before requesting another code.', verification, csrf: 'updated' },
    { ok: true, user: confirmed }
  ];
  const account = openWorkspace({ user: current, fetch: async (url, options) => {
    if (url.endsWith('/verify-email')) {
      assert.equal(options.body.get('token'), 'updated');
      assert.equal(options.body.get('code'), '0123');
    }
    const reply = replies.shift();
    return { ok: reply.ok, json: async () => reply };
  }});

  const pending = await account.updateProfile({ name: current.name, email: verification.email });
  assert.equal(pending.verification.retryAfter, 54);
  assert.equal(account.getCurrentUserSync(), current);
  await account.verifyEmail(verification.id, '0123');
  assert.equal(account.getCurrentUserSync(), confirmed);
});
