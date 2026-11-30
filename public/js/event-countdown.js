/* Count down to the server's scheduled start in either event view. */
(function (global) {
  'use strict';

  var minute = 60 * 1000;
  var timeout;

  function format(remaining) {
    var minutes = Math.floor(remaining / minute);
    if (!minutes) return 'Starts in less than a minute';

    var units = [
      [Math.floor(minutes / (24 * 60)), 'day'],
      [Math.floor(minutes / 60) % 24, 'hour'],
      [minutes % 60, 'minute']
    ];
    var parts = units.filter(function (unit) {
      return unit[0] > 0;
    }).map(function (unit) {
      return unit[0] + ' ' + unit[1] + (unit[0] === 1 ? '' : 's');
    });
    return 'Starts in ' + parts.join(' ');
  }

  function update() {
    global.clearTimeout(timeout);
    var badge = document.querySelector('[data-event-start]');
    if (!badge) return;

    var remaining = Number(badge.dataset.eventStart) * 1000 - Date.now();
    badge.hidden = !Number.isFinite(remaining) || remaining <= 0;
    if (badge.hidden) return;

    badge.textContent = format(remaining);
    // Refresh when the number of full minutes changes, or exactly at the start.
    timeout = global.setTimeout(update, Math.min(remaining, remaining % minute + 1));
  }

  document.addEventListener('visibilitychange', update);
  global.addEventListener('pageshow', update);
  global.EP.eventCountdown = { update: update };
})(window);
