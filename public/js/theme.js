/* ==========================================================================
   Theme + appearance state (persisted, applied before first paint in layout).
   ========================================================================== */

(function (global) {
  'use strict';

  var KEY = 'ep.appearance.v1';
  var DEFAULTS = { theme: 'light', surface: 'hybrid', glass: 'medium' };
  var prefs = Object.assign({}, DEFAULTS);

  try {
    var raw = global.localStorage ? global.localStorage.getItem(KEY) : null;
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (saved.theme === 'light' || saved.theme === 'dark') prefs.theme = saved.theme;
        if (saved.surface === 'classic' || saved.surface === 'hybrid') prefs.surface = saved.surface;
        if (['subtle', 'medium', 'strong'].indexOf(saved.glass) >= 0) prefs.glass = saved.glass;
      }
    }
  } catch (err) { /* defaults apply */ }

  function apply() {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-surface', prefs.surface);
    root.setAttribute('data-glass', prefs.glass);
    root.classList.toggle('reduced-motion', global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var btn = document.getElementById('themeToggleBtn');
    if (btn) {
      var dark = prefs.theme === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      var icon = btn.querySelector('[data-lucide]');
      if (icon) icon.setAttribute('data-lucide', dark ? 'moon' : 'sun');
      if (global.EP && global.EP.ui) global.EP.ui.hydrateIcons(btn);
    }
    var badge = document.getElementById('appearanceStatusBadge');
    if (badge) badge.textContent = (prefs.surface === 'classic' ? 'Classic' : 'Glass') + ' · ' + prefs.glass;
  }

  function set(patch) {
    prefs = Object.assign({}, prefs, patch || {});
    try {
      if (global.localStorage) global.localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch (err) { /* in-memory preference still applies */ }
    apply();
    if (global.EP && global.EP.animations) global.EP.animations.refreshNavPill(true);
  }

  function toggle() {
    set({ theme: prefs.theme === 'dark' ? 'light' : 'dark' });
  }

  global.EP = global.EP || {};
  global.EP.theme = {
    get: function () { return Object.assign({}, prefs); },
    set: set,
    toggle: toggle,
    apply: apply
  };
  apply();
})(window);
