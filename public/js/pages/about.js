/* ==========================================================================
   About Us — all content lives in app/Views/pages/about.php.
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};

  function init(root) {
    if (!root) return;
    if (EP.ui) EP.ui.hydrateIcons(root);
    if (EP.animations) EP.animations.reveal(root);
  }

  EP.pages = EP.pages || {};
  EP.pages.about = { init: init };
})(window);
