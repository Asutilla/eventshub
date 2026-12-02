/* Enhance the view selected by CodeIgniter. */
(function (global) {
  'use strict';

  var EP = global.EP;

  function followLegacyBookmark(root) {
    if (root.dataset.view === 'pages/not_found' || root.dataset.view === 'pages/event_info') return false;
    var hash = global.location.hash.toLowerCase().replace(/^#\/?/, '');
    var registration = /^account\/register\/(\d+)\/?$/.exec(hash);
    var event = /^events\/(\d+)(?:\/(details|planner|tasks|reports))?\/?$/.exec(hash);
    var page = /^(home|events|calendar|about-us|account)\/?$/.exec(hash);
    var destination;
    if (registration) destination = EP.urls.account + '?register=' + registration[1];
    else if (event) destination = EP.urls.events + '/' + event[1] + '/' + (event[2] || 'details');
    else if (page) destination = EP.urls[page[1]];
    else if (/^(overview|planner|tasks|ai-assistant|reports)$/.test(hash)) destination = EP.urls.home;
    else return false;

    var target = new URL(destination, global.location.href);
    var current = global.location;
    var withoutIndex = function (path) { return path.replace(/\/index\.php(?=\/|$)/, '').replace(/\/$/, ''); };
    var currentPath = withoutIndex(current.pathname);
    var targetPath = withoutIndex(target.pathname);
    var samePage = currentPath === targetPath || (destination === EP.urls.home && root.dataset.view === 'pages/home');
    if (samePage && (!target.search || current.search === target.search)) {
      global.history.replaceState(null, '', current.pathname + current.search);
      return false;
    }

    global.location.replace(destination);
    return true;
  }

  function bindAccountMenu() {
    var avatar = document.getElementById('avatarBtn');
    var menu = document.getElementById('accountMenu');
    var wrap = document.getElementById('accountMenuWrap');

    function close() {
      menu.hidden = true;
      avatar.setAttribute('aria-expanded', 'false');
    }

    avatar.addEventListener('click', function () {
      if (!EP.account.getCurrentUserSync()) {
        global.location.assign(EP.urls.account);
        return;
      }
      menu.hidden = !menu.hidden;
      avatar.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) menu.querySelector('[role="menuitem"]').focus();
    });

    menu.querySelector('[data-account-menu-action="logout"]').addEventListener('click', async function () {
      close();
      var result = await EP.account.signOut();
      if (result.ok) global.location.replace(EP.urls.account);
      else EP.ui.toast(result.error, 'warning');
    });

    document.addEventListener('click', function (event) {
      if (!wrap.contains(event.target)) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) {
        close();
        avatar.focus();
      }
    });

    EP.ui.renderAccountAvatar(EP.account.getCurrentUserSync());
  }

  function bindArchivePicker(root) {
    var picker = root.querySelector('#archiveEventPicker');
    var dialog = root.querySelector('#eventArchiveDialog');
    if (!picker || !dialog) return;
    var form = dialog.querySelector('form');
    var close = dialog.querySelector('[data-close-archive]');

    picker.addEventListener('click', function () { dialog.showModal(); });
    close.addEventListener('click', function () { dialog.close(); });
    if (!form) return;

    var submit = form.querySelector('[type="submit"]');
    var error = form.querySelector('[role="alert"]');
    dialog.addEventListener('close', function () {
      form.reset();
      error.hidden = true;
    });
    dialog.addEventListener('cancel', function (event) {
      if (submit.disabled) event.preventDefault();
    });
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      close.disabled = true;
      error.hidden = true;
      try {
        await EP.store.setArchived(form.elements.event.value, true);
        global.location.assign(EP.urls.events + '?view=archived');
      } catch (problem) {
        error.textContent = problem.message;
        error.hidden = false;
        submit.disabled = false;
        close.disabled = false;
      }
    });
  }

  function bindRegistrationDialogs(root) {
    var registrations = root.querySelectorAll('[data-event-registration]');
    if (!registrations.length) return;
    registrations.forEach(function (registration) {
      var trigger = registration.querySelector('[aria-haspopup="dialog"]');
      var dialog = registration.querySelector('dialog');
      var close = dialog.querySelector('[data-cancel-registration]');
      var form = dialog.querySelector('form');
      var confirm = form.querySelector('[type="submit"]');
      var progress = dialog.querySelector('.request-progress');

      trigger.addEventListener('click', function () { dialog.showModal(); });
      close.addEventListener('click', function () { dialog.close(); });
      dialog.addEventListener('close', function () {
        confirm.disabled = close.disabled = false;
        progress.textContent = '';
        trigger.focus({ preventScroll: true });
      });
      dialog.addEventListener('cancel', function (event) {
        if (confirm.disabled) event.preventDefault();
      });
      global.addEventListener('pagehide', function () {
        if (dialog.open) dialog.close();
      });
    });
    document.addEventListener('submit', function (event) {
      var form = event.target;
      if (!form.matches('.event-registration-dialog__actions') || event.defaultPrevented) return;
      var confirm = form.querySelector('[type="submit"]');
      if (confirm.disabled || !form.closest('dialog').open) {
        event.preventDefault();
        return;
      }
      confirm.disabled = form.querySelector('[data-cancel-registration]').disabled = true;
      form.closest('dialog').querySelector('.request-progress').textContent = 'Registering you and sending your QR ticket…';
    });
  }

  function boot() {
    var root = document.getElementById('pageContainer');
    if (followLegacyBookmark(root)) return;
    bindAccountMenu();
    document.getElementById('themeToggleBtn').addEventListener('click', function () { EP.theme.toggle(); });
    document.addEventListener('click', function (event) {
      var card = event.target.closest('[data-event-card]');
      if (card && !event.target.closest('a, button, input, select') && !global.getSelection().toString()) {
        global.location.assign(card.querySelector('.event-card__foot a').href);
      }
    });

    var active = document.querySelector('.nav-link[aria-current="page"]');
    if (active && global.innerWidth <= 980 && global.innerWidth > 760) {
      active.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    if (EP.animations.reduced()) document.documentElement.classList.add('reduced-motion');
    if (root.dataset.view === 'pages/event') EP.pages.eventWorkspace.init(root, root.dataset);
    if (root.dataset.view === 'pages/events') bindArchivePicker(root);
    if (root.dataset.view === 'pages/event_info') EP.eventCountdown.update();
    if (root.dataset.view === 'pages/account') EP.pages.account.init(root);
    var assistant = document.getElementById('aiMount');
    if (assistant) {
      EP.components.ai.mount(assistant, EP.store?.getEvent(root.dataset.eventId));
    }
    // Bind after the assistant's document-level CSRF refresh listener.
    bindRegistrationDialogs(root);
    EP.ui.hydrateIcons();
    EP.animations.reveal(root);
    EP.animations.refreshNavPill(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
