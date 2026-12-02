/* Permanent deletion is available only after an organizer removes an archived event. */
(function () {
  'use strict';
  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-purge-event]');
    if (!form) return;
    var name = form.dataset.eventTitle;
    if (!window.confirm('Permanently delete "' + name + '" and its complete history, including registrations and check-ins? It will be removed from campus reports. This cannot be undone.')) {
      event.preventDefault();
      return;
    }
    form.querySelector('button[type="submit"]').disabled = true;
  });
})();
