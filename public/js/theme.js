/* ==========================================================================
   Light/dark theme (persisted, applied before first paint in layout).
   ========================================================================== */

(function (global) {
  'use strict';

  var KEY = 'ep.appearance.v1';
  var root = document.documentElement;

  function apply() {
    root.classList.toggle('reduced-motion', global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var btn = document.getElementById('themeToggleBtn');
    if (btn) {
      var dark = root.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      var icon = btn.querySelector('[data-lucide]');
      if (icon) icon.setAttribute('data-lucide', dark ? 'moon' : 'sun');
      if (global.EP && global.EP.ui) global.EP.ui.hydrateIcons(btn);
    }
  }

  function toggle() {
    var theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    try {
      global.localStorage.setItem(KEY, JSON.stringify({ theme: theme }));
    } catch (err) { /* in-memory preference still applies */ }
    apply();
    if (global.EP && global.EP.animations) global.EP.animations.refreshNavPill(true);
  }

  global.EP = global.EP || {};
  global.EP.theme = { toggle: toggle };
  apply();
})(window);
