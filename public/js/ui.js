/* ==========================================================================
   Small shared UI helpers (escaping, dates, icons, toasts, modal focus).
   ========================================================================== */

(function (global) {
  'use strict';

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function parts(dateString) {
    var p = String(dateString || '').split('-');
    return { y: parseInt(p[0], 10), m: parseInt(p[1], 10), d: parseInt(p[2], 10) };
  }

  function formatShortDate(dateString) {
    var p = parts(dateString);
    if (!p.m || !p.d) return String(dateString || '—');
    return MONTHS[p.m - 1] + ' ' + String(p.d).padStart(2, '0');
  }

  function formatLongDate(dateString) {
    var p = parts(dateString);
    if (!p.m || !p.d || !p.y) return String(dateString || '—');
    return MONTHS_LONG[p.m - 1] + ' ' + p.d + ', ' + p.y;
  }

  function formatTime(value) {
    var raw = String(value || '').trim();
    if (!raw) return '—';
    var p = raw.split(':');
    if (p.length < 2) return raw;
    var h = parseInt(p[0], 10);
    var suffix = h >= 12 ? 'PM' : 'AM';
    var hour12 = h % 12 || 12;
    return String(hour12).padStart(2, '0') + ':' + p[1] + ' ' + suffix;
  }

  function icon(name, extraClass) {
    return '<i data-lucide="' + escapeHtml(name) + '"' + (extraClass ? ' class="' + escapeHtml(extraClass) + '"' : '') + ' aria-hidden="true"></i>';
  }

  function hydrateIcons(root) {
    if (global.lucide && typeof global.lucide.createIcons === 'function') {
      try {
        global.lucide.createIcons(root ? { attrs: {}, nameAttr: 'data-lucide' } : undefined);
      } catch (err) {
        try { global.lucide.createIcons(); } catch (ignored) { /* icon hydration is optional */ }
      }
    }
  }

  var toastTimers = [];
  var keyedToastElements = {};
  var keyedToastTimers = {};
  function toast(message, kind, key) {
    var region = document.getElementById('toastRegion');
    if (!region) return;
    if (key && keyedToastElements[key] && keyedToastElements[key].parentNode) {
      keyedToastElements[key].parentNode.removeChild(keyedToastElements[key]);
      global.clearTimeout(keyedToastTimers[key]);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    if (key) el.setAttribute('data-toast-key', key);
    el.innerHTML = icon(kind === 'warning' ? 'triangle-alert' : 'circle-check') + '<span>' + escapeHtml(message) + '</span>';
    region.appendChild(el);
    var timer = global.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
      if (key && keyedToastElements[key] === el) {
        delete keyedToastElements[key];
        delete keyedToastTimers[key];
      }
    }, 3600);
    if (key) {
      keyedToastElements[key] = el;
      keyedToastTimers[key] = timer;
      return;
    }
    toastTimers.push(timer);
    if (toastTimers.length > 6) global.clearTimeout(toastTimers.shift());
  }

  function setOverlay(el, open) {
    if (!el) return;
    if (open) {
      el.hidden = false;
      el.removeAttribute('aria-hidden');
    } else {
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
    }
  }

  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocus(container, event) {
    if (!container || event.key !== 'Tab') return;
    var nodes = Array.prototype.slice.call(container.querySelectorAll(FOCUSABLE))
      .filter(function (n) { return n.offsetParent !== null || n === document.activeElement; });
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function todayISO() {
    var clock = global.EP.campusClock;
    var now = clock.now + global.performance.now() - clock.loadedAt;
    var parts = new Intl.DateTimeFormat('en', {
      timeZone: clock.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
    var date = {};
    parts.forEach(function (part) { date[part.type] = part.value; });
    return date.year + '-' + date.month + '-' + date.day;
  }

  function renderAvatar(element, user) {
    var initials = user.name.trim().split(/\s+/).slice(0, 2).map(function (part) {
      return Array.from(part)[0] || '';
    }).join('').toUpperCase();
    element.textContent = initials;
    if (!user.photoUrl) return;

    var image = document.createElement('img');
    image.alt = '';
    image.addEventListener('error', function () {
      if (image.parentNode === element) element.textContent = initials;
    });
    image.src = user.photoUrl;
    element.replaceChildren(image);
  }

  function renderAccountAvatar(user) {
    var button = document.getElementById('avatarBtn');
    if (!button || !user) return;
    renderAvatar(button, user);
    button.setAttribute('aria-label', 'Account: ' + user.name);
    button.title = user.name;
  }

  global.EP = global.EP || {};
  global.EP.ui = {
    escapeHtml: escapeHtml,
    formatShortDate: formatShortDate,
    formatLongDate: formatLongDate,
    formatTime: formatTime,
    icon: icon,
    hydrateIcons: hydrateIcons,
    toast: toast,
    setOverlay: setOverlay,
    trapFocus: trapFocus,
    todayISO: todayISO,
    renderAvatar: renderAvatar,
    renderAccountAvatar: renderAccountAvatar,
    months: MONTHS,
    monthsLong: MONTHS_LONG
  };
})(window);
