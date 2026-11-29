/* The server owns the account and session. Local tasks need only a roster
   of display names for people previously seen in this browser workspace. */
(function (global) {
  'use strict';

  var EP = global.EP;
  var config = EP.accountConfig;
  var current = config.user;
  var pending = false;
  var rosterKey = 'eventshub.workspace-members.v1';
  var members = new Map();

  function remember(user) {
    if (user && typeof user.id === 'string' && typeof user.name === 'string') {
      members.set(user.id, { id: user.id, name: user.name });
    }
  }

  function loadLabels(key) {
    try {
      var list = JSON.parse(global.localStorage.getItem(key) || '[]');
      if (Array.isArray(list)) list.forEach(remember);
    } catch (error) { /* No usable local roster. */ }
  }

  function saveLabels() {
    loadLabels(rosterKey);
    remember(current);
    try {
      global.localStorage.setItem(rosterKey, JSON.stringify(Array.from(members.values())));
      global.localStorage.removeItem('eventshub.accounts.v1');
      global.localStorage.removeItem('eventshub.session.v1');
    } catch (error) { /* Auth also works with browser storage disabled. */ }
  }

  loadLabels('eventshub.accounts.v1');
  saveLabels();

  async function submit(action, fields) {
    if (pending) return { ok: false, error: 'An account request is already in progress.' };
    pending = true;
    try {
      var body = new URLSearchParams(fields);
      body.set(config.csrfName, config.csrf);
      var response = await global.fetch(config.base + action, {
        method: 'POST', credentials: 'same-origin', body: body,
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
      });
      if (response.status === 403) {
        return { ok: false, error: 'Refresh this page and try again.' };
      }
      var result = await response.json();
      if (result.csrf) config.csrf = result.csrf;
      if (!response.ok || !result.ok) {
        return { ok: false, error: result.error || 'The request could not be completed.' };
      }
      current = result.user;
      saveLabels();
      return result;
    } catch (error) {
      return { ok: false, error: 'Could not reach EventsHub. Refresh the page and try again.' };
    } finally {
      pending = false;
    }
  }

  EP.account = {
    getUsers: function () { loadLabels(rosterKey); remember(current); return Array.from(members.values()); },
    getCurrentUserSync: function () { return current; },
    getCurrentUser: function () { return Promise.resolve(current); },
    signUp: function (input) { return submit('signup', input); },
    login: function (input) { return submit('login', input); },
    updateProfile: function (input) { return submit('profile', input); },
    changePassword: function (input) { return submit('password', input); },
    signOut: function () { return submit('logout'); }
  };
})(window);
