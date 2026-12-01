(function () {
  'use strict';

  var queue = document.getElementById('adminReviewQueue');
  if (!queue) return;
  var status = document.getElementById('adminReviewQueueStatus');
  var automaticMessage = 'Updates automatically every 5 seconds.';
  var checking = false;
  var unavailable = false;
  var retrying = false;

  function updateQueue(html) {
    var template = document.createElement('template');
    template.innerHTML = html;
    var incoming = Array.from(template.content.children);
    var ids = new Set(incoming.map(function (item) { return item.id; }));
    var existing = new Map();
    var focused = document.activeElement;
    var changed = false;

    Array.from(queue.children).forEach(function (item) {
      if (ids.has(item.id)) {
        existing.set(item.id, item);
      } else {
        item.remove();
        changed = true;
      }
    });

    var next = queue.firstElementChild;
    incoming.forEach(function (item) {
      var current = existing.get(item.id);
      if (current) {
        var details = current.querySelector('[data-review-details]');
        if (details) {
          var newDetails = item.querySelector('[data-review-details]');
          if (!details.isEqualNode(newDetails)) {
            details.replaceWith(newDetails);
            changed = true;
          }
          var tokenName = window.EP.accountConfig.csrfName;
          current.querySelector('form').elements.namedItem(tokenName).value =
            item.querySelector('form').elements.namedItem(tokenName).value;
        }
        item = current;
      } else {
        changed = true;
      }
      if (item !== next) queue.insertBefore(item, next);
      next = item.nextElementSibling;
    });

    if (queue.contains(focused) && focused !== document.activeElement) focused.focus({ preventScroll: true });
    return changed;
  }

  async function refresh() {
    if (document.hidden || checking || unavailable) return;
    checking = true;
    try {
      var response = await fetch(queue.dataset.url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (response.status === 404) {
        unavailable = true;
        queue.replaceChildren();
        status.textContent = 'Review access is no longer available. Reopen the review queue to try again.';
        return;
      }
      if (!response.ok) throw new Error('Could not refresh the review queue.');
      var data = await response.json();
      if (updateQueue(data.html)) {
        status.textContent = 'Review queue updated.';
      } else if (retrying) {
        status.textContent = automaticMessage;
      }
      retrying = false;
    } catch (error) {
      if (!retrying) status.textContent = 'Couldn’t refresh the review queue. Retrying automatically.';
      retrying = true;
    } finally {
      checking = false;
    }
  }

  status.textContent = automaticMessage;
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) refresh();
  });
  window.setInterval(refresh, 5000);
})();
