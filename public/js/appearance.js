/* ==========================================================================
   Appearance popover controls.
   ========================================================================== */

(function (global) {
  'use strict';

  function init() {
    var trigger = document.getElementById('appearanceTriggerBtn');
    var popover = document.getElementById('appearancePopover');
    if (!trigger || !popover) return;

    function close() {
      popover.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    }
    function open() {
      sync();
      popover.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      var first = popover.querySelector('button');
      if (first) first.focus();
    }

    function sync() {
      var prefs = global.EP.theme.get();
      [['theme', 'data-theme-value'], ['surface', 'data-surface-value'], ['glass', 'data-glass-value']].forEach(function (pair) {
        popover.querySelectorAll('[' + pair[1] + ']').forEach(function (btn) {
          btn.classList.toggle('is-active', btn.getAttribute(pair[1]) === prefs[pair[0]]);
          btn.setAttribute('aria-pressed', String(btn.getAttribute(pair[1]) === prefs[pair[0]]));
        });
      });
      popover.querySelectorAll('#glassIntensityGroup button').forEach(function (btn) {
        btn.disabled = prefs.surface === 'classic';
      });
    }

    trigger.addEventListener('click', function (event) {
      event.stopPropagation();
      if (popover.hidden) open(); else close();
    });

    popover.addEventListener('click', function (event) {
      var btn = event.target.closest('button');
      if (!btn) return;
      var patch = null;
      if (btn.hasAttribute('data-theme-value')) patch = { theme: btn.getAttribute('data-theme-value') };
      if (btn.hasAttribute('data-surface-value')) patch = { surface: btn.getAttribute('data-surface-value') };
      if (btn.hasAttribute('data-glass-value')) patch = { glass: btn.getAttribute('data-glass-value') };
      if (patch) {
        global.EP.theme.set(patch);
        sync();
      }
    });

    document.addEventListener('click', function (event) {
      if (!popover.hidden && !popover.contains(event.target) && !trigger.contains(event.target)) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !popover.hidden) {
        close();
        trigger.focus();
      }
      if (!popover.hidden) global.EP.ui.trapFocus(popover, event);
    });
  }

  global.EP = global.EP || {};
  global.EP.appearance = { init: init };
  init();
})(window);
