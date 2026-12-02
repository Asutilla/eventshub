(function () {
  'use strict';

  var root = document.getElementById('notifications');
  if (!root) return;

  var config = window.EP.accountConfig;
  var bell = document.getElementById('notificationBell');
  var badge = document.getElementById('notificationCount');
  var panel = document.getElementById('notificationPanel');
  var list = document.getElementById('notificationList');
  var status = document.getElementById('notificationStatus');
  var all = document.getElementById('notificationsReadAll');
  var older = document.getElementById('notificationsOlder');
  var url = root.dataset.url;
  var next = null;
  var pendingFeed;
  var saving = false;
  var unread = 0;
  var dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  async function request(path, options) {
    var response = await fetch(url + path, {
      cache: 'no-store',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      ...options
    });
    if (!response.ok) throw new Error('Notification request failed.');
    return response.json();
  }

  function updateBell(count) {
    unread = count;
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? '99+' : count;
    bell.classList.toggle('has-unread', count > 0);
    bell.setAttribute('aria-label', count ? 'Notifications, ' + count + ' unread' : 'Notifications');
    all.setAttribute('aria-disabled', String(saving || count === 0));
  }

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function notificationItem(item) {
    var row = document.createElement('li');
    var link = document.createElement('a');
    link.className = 'notifications__item';
    link.classList.toggle('is-unread', !item.read);
    link.href = item.url;
    if (!item.read) link.dataset.unreadId = item.id;
    var title = document.createElement('strong');
    title.textContent = item.title + (item.read ? '' : ' · Unread');
    var message = document.createElement('span');
    message.textContent = item.message;
    var time = document.createElement('time');
    time.dateTime = item.createdAt;
    time.textContent = dates.format(new Date(item.createdAt));
    link.append(title, message, time);
    row.append(link);
    return row;
  }

  async function load(showList, before) {
    pendingFeed?.abort();
    var controller = new AbortController();
    pendingFeed = controller;
    var path = showList ? '?list=1' : '';
    if (before) path += '&before=' + before;
    try {
      var data = await request(path, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (data.userId !== config.user.id) throw new Error('Session changed.');
      updateBell(data.unread);
      if (!showList) return;
      if (!before) list.replaceChildren();
      var rows = data.items.map(notificationItem);
      list.append(...rows);
      next = data.next;
      if (before) rows[0]?.querySelector('a').focus();
      older.hidden = !next;
      showStatus(list.childElementCount ? '' : 'You have no notifications yet.');
    } catch (error) {
      if (showList && !controller.signal.aborted) showStatus('Could not load notifications. Please try again.');
    } finally {
      if (pendingFeed === controller) pendingFeed = null;
    }
  }

  async function markRead(id, destination) {
    if (saving) return;
    saving = true;
    pendingFeed?.abort();
    updateBell(unread);
    try {
      var session = await request('');
      if (session.userId !== config.user.id) throw new Error('Session changed.');
      var body = new URLSearchParams({ id: id, userId: session.userId, [config.csrfName]: session.csrf });
      var data = await request('/read', { method: 'POST', body: body });
      updateBell(data.unread);
      if (destination) {
        close();
        window.location.assign(destination);
      } else {
        await load(!panel.hidden);
      }
    } catch (error) {
      showStatus('Could not mark notifications as read. Please try again.');
    } finally {
      saving = false;
      updateBell(unread);
    }
  }

  function close() {
    panel.hidden = true;
    bell.setAttribute('aria-expanded', 'false');
  }

  bell.addEventListener('click', function () {
    if (!panel.hidden) {
      close();
      return;
    }
    panel.hidden = false;
    bell.setAttribute('aria-expanded', 'true');
    if (!saving) {
      list.replaceChildren();
      older.hidden = true;
      showStatus('Loading notifications…');
      load(true);
    }
  });
  document.addEventListener('click', function (event) {
    if (!root.contains(event.target) && !panel.hidden) close();
  });
  root.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) {
      event.stopPropagation();
      close();
      bell.focus();
    }
  });
  older.addEventListener('click', function () {
    if (next && !saving && !pendingFeed) load(true, next);
  });
  all.addEventListener('click', function () {
    if (unread) markRead('all');
  });
  list.addEventListener('click', function (event) {
    var link = event.target.closest('[data-unread-id]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      markRead(link.dataset.unreadId);
      return;
    }
    event.preventDefault();
    markRead(link.dataset.unreadId, link.href);
  });

  function refreshCount() {
    if (!document.hidden && !saving && !pendingFeed && panel.hidden) load(false);
  }
  refreshCount();
  document.addEventListener('visibilitychange', refreshCount);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted && !saving) load(!panel.hidden);
  });
  window.setInterval(refreshCount, 30000);
})();
