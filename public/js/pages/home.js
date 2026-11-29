/* ==========================================================================
   Home — markup lives in app/Views/pages/home.php.
   JS only mounts the schedule and hydrates icons/reveal animations.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};

  function hydrate(root) {
    if (!root) return;
    var mount = root.querySelector('#scheduleMount');
    if (mount && EP.components.schedule) {
      mount.innerHTML = EP.components.schedule.render();
      EP.components.schedule.init(mount);
    }
    if (EP.ui) EP.ui.hydrateIcons(root);
    if (EP.animations) EP.animations.reveal(root);
  }

  EP.pages = EP.pages || {};
  EP.pages.home = { init: hydrate, hydrate: hydrate };
})(window);
