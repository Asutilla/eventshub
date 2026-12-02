/* Count down to the approved start using elapsed time since the server response. */
(function (global) {
  'use strict';

  var minute = 60 * 1000;
  var timeout;
  var clock = global.EP.campusClock;
  var dateTime = new Intl.DateTimeFormat('en-PH', {
    timeZone: clock.timeZone, month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  });
  var zoneLabel = clock.timeZone === 'Asia/Manila' ? 'PHT' : clock.timeZone;

  function now() {
    return clock.now + (global.performance.now() - clock.loadedAt);
  }

  function formatCampusTime(timestamp) {
    return dateTime.format(timestamp * 1000) + ' ' + zoneLabel;
  }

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
    var approved = document.querySelector('[data-event-approved]');
    if (approved && approved.hidden) {
      approved.textContent = 'Approved ' + formatCampusTime(Number(approved.dataset.eventApproved));
      approved.hidden = false;
    }
    var badge = document.querySelector('[data-event-start]');
    if (!badge) return;

    var remaining = Number(badge.dataset.eventStart) * 1000 - now();
    badge.hidden = !Number.isFinite(remaining);
    if (badge.hidden) return;

    if (remaining <= 0) {
      var reachedStart = badge.dataset.started === 'false';
      badge.dataset.started = 'true';
      badge.textContent = 'Event started';
      if (reachedStart) document.dispatchEvent(new Event('event-countdown-ended'));
      return;
    }

    badge.dataset.started = 'false';
    badge.textContent = format(remaining);
    // Refresh when the number of full minutes changes, or exactly at the start.
    timeout = global.setTimeout(update, Math.min(remaining, remaining % minute + 1));
  }

  document.addEventListener('visibilitychange', update);
  global.addEventListener('pageshow', update);
  global.EP.eventCountdown = { update: update, now: now, formatCampusTime: formatCampusTime, zoneLabel: zoneLabel };
})(window);
