const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

function makeStorage(seed) {
  const values = new Map(Object.entries(seed || {}));
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

function loadAccount(storage) {
  const context = { crypto: webcrypto, localStorage: storage, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Promise, Math, Date, JSON, String, Object, Array };
  context.window = context;
  vm.runInNewContext(fs.readFileSync('public/js/account-store.js', 'utf8'), context);
  return context.EP.account;
}

test('sign up stores a salted password hash and signs the new account in', async () => {
  const storage = makeStorage();
  const account = loadAccount(storage);
  const result = await account.signUp({ name: 'Alex Reyes', email: ' ALEX@example.com ', password: 'eventshub-pass-1' });
  assert.equal(result.ok, true);
  assert.equal((await account.getCurrentUser()).email, 'alex@example.com');
  const records = JSON.parse(storage.getItem(account.ACCOUNTS_KEY));
  assert.equal(records[0].name, 'Alex Reyes');
  assert.notEqual(records[0].passwordHash, 'eventshub-pass-1');
  assert.ok(records[0].salt);
  assert.equal(storage.getItem(account.SESSION_KEY), JSON.stringify({ userId: records[0].id }));
});

test('duplicate email is rejected and a valid account can sign in after reload', async () => {
  const storage = makeStorage();
  const first = loadAccount(storage);
  await first.signUp({ name: 'Alex Reyes', email: 'alex@example.com', password: 'eventshub-pass-1' });
  first.signOut();
  assert.equal(storage.getItem(first.SESSION_KEY), null);
  const second = loadAccount(storage);
  assert.equal((await second.signUp({ name: 'A. Reyes', email: 'ALEX@example.com', password: 'eventshub-pass-2' })).ok, false);
  assert.equal((await second.login({ email: 'alex@example.com', password: 'eventshub-pass-1' })).ok, true);
  assert.equal((await second.getCurrentUser()).name, 'Alex Reyes');
  assert.equal((await second.login({ email: 'alex@example.com', password: 'wrong-password' })).ok, false);
});

test('invalid signup and unavailable crypto do not create an account', async () => {
  const storage = makeStorage();
  const account = loadAccount(storage);
  assert.equal((await account.signUp({ name: ' ', email: 'bad', password: 'short' })).ok, false);
  assert.equal(storage.getItem(account.ACCOUNTS_KEY), null);
  const noCryptoContext = { localStorage: storage, Promise, Math, Date, JSON, String, Object, Array };
  noCryptoContext.window = noCryptoContext;
  vm.runInNewContext(fs.readFileSync('public/js/account-store.js', 'utf8'), noCryptoContext);
  assert.equal((await noCryptoContext.EP.account.signUp({ name: 'A', email: 'a@example.com', password: 'long-enough-pass' })).ok, false);
});

test('malformed saved account data recovers as an empty account list', async () => {
  const storage = makeStorage({ 'eventshub.accounts.v1': '{bad json' });
  const account = loadAccount(storage);
  assert.equal(await account.getCurrentUser(), null);
  assert.equal((await account.login({ email: 'test@example.com', password: 'long-enough-pass' })).ok, false);
  assert.equal((await account.signUp({ name: 'Taylor', email: 'test@example.com', password: 'long-enough-pass' })).ok, true);
});

test('profile updates persist a trimmed name and normalized unique email', async () => {
  const storage = makeStorage();
  const account = loadAccount(storage);
  await account.signUp({ name: 'Alex Reyes', email: 'alex@example.com', password: 'eventshub-pass-1' });
  const updated = await account.updateProfile({ name: '  Alex R.  ', email: ' ALEX.R@example.com ' });
  assert.equal(updated.ok, true);
  assert.equal(updated.user.name, 'Alex R.');
  assert.equal(updated.user.email, 'alex.r@example.com');
  assert.deepEqual(await account.getCurrentUser(), updated.user);

  await account.signUp({ name: 'Bianca Santos', email: 'bianca@example.com', password: 'eventshub-pass-2' });
  const duplicate = await account.updateProfile({ name: 'Bianca Santos', email: 'alex.r@example.com' });
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.error, /already exists/i);
});

test('profile edits reject blank names and malformed email addresses', async () => {
  const account = loadAccount(makeStorage());
  await account.signUp({ name: 'Alex Reyes', email: 'alex@example.com', password: 'eventshub-pass-1' });
  assert.equal((await account.updateProfile({ name: ' ', email: 'alex@example.com' })).ok, false);
  assert.equal((await account.updateProfile({ name: 'Alex', email: 'not-an-email' })).ok, false);
});

test('password changes require the correct current password', async () => {
  const storage = makeStorage();
  const account = loadAccount(storage);
  await account.signUp({ name: 'Alex Reyes', email: 'alex@example.com', password: 'eventshub-pass-1' });
  assert.equal((await account.changePassword({ currentPassword: 'wrong-password', newPassword: 'new-eventshub-pass' })).ok, false);
  assert.equal((await account.login({ email: 'alex@example.com', password: 'eventshub-pass-1' })).ok, true);
  assert.equal((await account.changePassword({ currentPassword: 'eventshub-pass-1', newPassword: 'new-eventshub-pass' })).ok, true);
  assert.equal((await account.login({ email: 'alex@example.com', password: 'new-eventshub-pass' })).ok, true);
});
