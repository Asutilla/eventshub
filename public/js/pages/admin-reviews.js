(function () {
  'use strict';

  var queue = document.getElementById('adminReviewQueue');
  if (!queue) return;
  var status = document.getElementById('adminReviewQueueStatus');
  var automaticMessage = 'Updates automatically every 5 seconds.';
  var checking = false;
  var unavailable = false;
  var retrying = false;
  var summaryRequested = false;
  var preparedDecision = null;
  var preparingDecision = false;

  function enableSummaryButtons(container) {
    container.querySelectorAll('[data-summary-url]').forEach(function (button) { button.hidden = false; });
  }

  async function freshToken() {
    var response = await fetch(window.EP.assistantConfig.tokenUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not connect. Try again.');
    var data = await response.json();
    if (!data.csrf || !data.userId || data.userId !== window.EP.accountConfig.user.id) {
      throw new Error('Your session changed. Reload the review queue.');
    }
    return data.csrf;
  }

  queue.addEventListener('click', async function (event) {
    var button = event.target.closest('[data-summary-url]');
    if (!button || preparingDecision) return;
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    var text = panel.querySelector('[data-summary-text]');
    if (button.dataset.ready) {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
      button.textContent = panel.hidden ? 'Show summary' : 'Hide summary';
      return;
    }
    if (button.disabled) return;
    summaryRequested = true;
    button.disabled = true;
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    text.textContent = 'Reading the proposal…';
    try {
      var body = new URLSearchParams();
      body.set(window.EP.accountConfig.csrfName, await freshToken());
      if (!queue.contains(button)) return;
      var response = await fetch(button.dataset.summaryUrl, {
        method: 'POST', body: body, headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
      });
      var data = await response.json();
      if (!response.ok || typeof data.summary !== 'string') {
        throw new Error(data.error || 'Could not prepare a summary. Try again or read the full proposal.');
      }
      if (!queue.contains(button)) return;
      text.textContent = data.summary;
      button.dataset.ready = 'true';
      button.textContent = 'Hide summary';
    } catch (error) {
      text.textContent = error instanceof SyntaxError ? 'Reload the queue or read the full proposal.' : error.message;
      button.textContent = 'Retry summary';
    } finally {
      button.disabled = false;
    }
  });

  // Summary POSTs rotate the session token before the provider replies. A reviewer
  // can still act immediately, including while a summary or queue poll is in flight.
  queue.addEventListener('submit', async function (event) {
    var form = event.target;
    if (!summaryRequested || form === preparedDecision || !form.matches('.event-review-form')) return;
    event.preventDefault();
    if (preparingDecision) return;
    preparingDecision = true;
    var submitter = event.submitter;
    try {
      var token = await freshToken();
      if (!queue.contains(form)) return;
      form.elements.namedItem(window.EP.accountConfig.csrfName).value = token;
      preparedDecision = form;
      form.requestSubmit(submitter);
    } catch (error) {
      status.textContent = 'Your decision was not sent. Refresh the queue and try again.';
    } finally {
      preparedDecision = null;
      preparingDecision = false;
    }
  });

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
        enableSummaryButtons(item);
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

  enableSummaryButtons(queue);
  status.textContent = automaticMessage;
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) refresh();
  });
  window.setInterval(refresh, 5000);
})();
