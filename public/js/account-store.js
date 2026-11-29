/* ========================================================================
   Local demo account records. Passwords are salted and derived with PBKDF2.
   This browser-only store does not provide server authentication.
   ======================================================================== */

(function (global) {
  'use strict';

  var ACCOUNTS_KEY = 'eventshub.accounts.v1';
  var SESSION_KEY = 'eventshub.session.v1';
  var ITERATIONS = 120000;
  var encoder = typeof global.TextEncoder === 'function' ? new global.TextEncoder() : null;

  function hex(bytes) {
    return Array.prototype.map.call(bytes, function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
  }

  function bytesFromHex(value) {
    var bytes = new Uint8Array(value.length / 2);
    for (var i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
    return bytes;
  }

  function storageAvailable() {
    try {
      if (!global.localStorage) return false;
      var probe = 'eventshub.account.probe';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      return true;
    } catch (err) { return false; }
  }

  function readAccounts() {
    try {
      var parsed = JSON.parse(global.localStorage.getItem(ACCOUNTS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(function (user) {
        return user && typeof user.id === 'string' && typeof user.email === 'string' && typeof user.passwordHash === 'string';
      }) : [];
    } catch (err) { return []; }
  }

  function publicUser(user) {
    return { id: user.id, name: user.name, email: user.email };
  }

  function currentUser() {
    try {
      if (!global.localStorage) return null;
      var session = JSON.parse(global.localStorage.getItem(SESSION_KEY) || 'null');
      if (!session || typeof session.userId !== 'string') return null;
      var user = readAccounts().find(function (item) { return item.id === session.userId; });
      return user ? publicUser(user) : null;
    } catch (err) { return null; }
  }

  function derive(password, salt) {
    if (!global.crypto || !global.crypto.subtle || !encoder) return Promise.reject(new Error('Secure password hashing is unavailable in this browser.'));
    return global.crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']).then(function (key) {
      return global.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: bytesFromHex(salt), iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
    }).then(function (bits) { return hex(new Uint8Array(bits)); });
  }

  function validation(name, email, password) {
    if (!String(name || '').trim()) return 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())) return 'Enter a valid email address.';
    if (String(password || '').length < 8) return 'Use a password with at least 8 characters.';
    return '';
  }

  var account = {
    ACCOUNTS_KEY: ACCOUNTS_KEY,
    SESSION_KEY: SESSION_KEY,

    getUsers: function () {
      return readAccounts().map(publicUser);
    },

    getCurrentUserSync: currentUser,

    signUp: function (input) {
      var data = input || {};
      var name = String(data.name || '').trim();
      var email = String(data.email || '').trim().toLowerCase();
      var password = String(data.password || '');
      var error = validation(name, email, password);
      if (error) return Promise.resolve({ ok: false, error: error });
      if (!storageAvailable()) return Promise.resolve({ ok: false, error: 'Browser storage is unavailable. Enable local storage and try again.' });
      if (!global.crypto || !global.crypto.getRandomValues || !global.crypto.subtle || !encoder) {
        return Promise.resolve({ ok: false, error: 'Secure password hashing is unavailable. Open EventsHub on localhost or a secure connection.' });
      }
      var accounts = readAccounts();
      if (accounts.some(function (user) { return user.email === email; })) return Promise.resolve({ ok: false, error: 'An account with this email already exists.' });
      var saltBytes = new Uint8Array(16);
      global.crypto.getRandomValues(saltBytes);
      var salt = hex(saltBytes);
      return derive(password, salt).then(function (passwordHash) {
        var user = { id: 'user-' + hex(global.crypto.getRandomValues(new Uint8Array(12))), name: name, email: email, salt: salt, passwordHash: passwordHash };
        accounts.push(user);
        global.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        global.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
        return { ok: true, user: publicUser(user) };
      }).catch(function () {
        return { ok: false, error: 'The account could not be saved. Check browser storage and try again.' };
      });
    },

    login: function (input) {
      var data = input || {};
      var email = String(data.email || '').trim().toLowerCase();
      var password = String(data.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) return Promise.resolve({ ok: false, error: 'Enter your email and password.' });
      if (!storageAvailable()) return Promise.resolve({ ok: false, error: 'Browser storage is unavailable. Enable local storage and try again.' });
      var user = readAccounts().find(function (item) { return item.email === email; });
      if (!user) return Promise.resolve({ ok: false, error: 'Email or password is incorrect.' });
      return derive(password, user.salt).then(function (passwordHash) {
        if (passwordHash !== user.passwordHash) return { ok: false, error: 'Email or password is incorrect.' };
        global.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
        return { ok: true, user: publicUser(user) };
      }).catch(function () { return { ok: false, error: 'Secure password checking is unavailable in this browser.' }; });
    },

    updateProfile: function (input) {
      var data = input || {};
      var activeUser = currentUser();
      var name = String(data.name || '').trim();
      var email = String(data.email || '').trim().toLowerCase();
      if (!activeUser) return Promise.resolve({ ok: false, error: 'Sign in before updating your profile.' });
      if (!name) return Promise.resolve({ ok: false, error: 'Enter your name.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.resolve({ ok: false, error: 'Enter a valid email address.' });
      if (!storageAvailable()) return Promise.resolve({ ok: false, error: 'Browser storage is unavailable. Enable local storage and try again.' });

      var accounts = readAccounts();
      var index = accounts.findIndex(function (user) { return user.id === activeUser.id; });
      if (index < 0) return Promise.resolve({ ok: false, error: 'Your account could not be found.' });
      if (accounts.some(function (user) { return user.id !== activeUser.id && user.email === email; })) {
        return Promise.resolve({ ok: false, error: 'An account with this email already exists.' });
      }
      accounts[index] = Object.assign({}, accounts[index], { name: name, email: email });
      try {
        global.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        return Promise.resolve({ ok: true, user: publicUser(accounts[index]) });
      } catch (err) {
        return Promise.resolve({ ok: false, error: 'Your profile could not be saved. Check browser storage and try again.' });
      }
    },

    changePassword: function (input) {
      var data = input || {};
      var activeUser = currentUser();
      var currentPassword = String(data.currentPassword || '');
      var newPassword = String(data.newPassword || '');
      if (!activeUser) return Promise.resolve({ ok: false, error: 'Sign in before changing your password.' });
      if (!currentPassword) return Promise.resolve({ ok: false, error: 'Enter your current password.' });
      if (newPassword.length < 8) return Promise.resolve({ ok: false, error: 'Use a new password with at least 8 characters.' });
      if (!storageAvailable()) return Promise.resolve({ ok: false, error: 'Browser storage is unavailable. Enable local storage and try again.' });

      var accounts = readAccounts();
      var index = accounts.findIndex(function (user) { return user.id === activeUser.id; });
      if (index < 0) return Promise.resolve({ ok: false, error: 'Your account could not be found.' });
      var user = accounts[index];
      return derive(currentPassword, user.salt).then(function (currentHash) {
        if (currentHash !== user.passwordHash) return { ok: false, error: 'Your current password is incorrect.' };
        var saltBytes = new Uint8Array(16);
        global.crypto.getRandomValues(saltBytes);
        var salt = hex(saltBytes);
        return derive(newPassword, salt).then(function (passwordHash) {
          accounts[index] = Object.assign({}, user, { salt: salt, passwordHash: passwordHash });
          global.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
          return { ok: true, user: publicUser(accounts[index]) };
        });
      }).catch(function () {
        return { ok: false, error: 'The password could not be updated. Check browser storage and try again.' };
      });
    },

    getCurrentUser: function () {
      return Promise.resolve(currentUser());
    },

    signOut: function () {
      try { if (global.localStorage) global.localStorage.removeItem(SESSION_KEY); }
      catch (err) { return false; }
      return true;
    }
  };

  global.EP = global.EP || {};
  global.EP.account = account;
})(window);
