/* Organizer controls for campus review and the public details being reviewed. */
(function (global) {
  'use strict';

  var EP = global.EP;
  var store = EP.store;
  var ui = EP.ui;
  var escape = ui.escapeHtml;

  function input(label, name, type, value, attributes) {
    return '<label class="field"><span>' + label + '</span><input name="' + name + '" type="' + type +
      '" value="' + escape(value) + '" ' + attributes + '></label>';
  }

  function editForm(event) {
    var zone = escape(EP.eventCountdown.zoneLabel);
    var categories = Array.from(new Set(store.getCategories().concat(event.category)));
    var options = categories.map(function (category) {
      return '<option' + (category === event.category ? ' selected' : '') + '>' + escape(category) + '</option>';
    }).join('');
    return '<details class="event-review-edit"><summary>Edit event details</summary>' +
      '<form class="event-review-form">' +
      input('Event name', 'title', 'text', event.title, 'required maxlength="255"') +
      input('Venue', 'venue', 'text', event.venue, 'required maxlength="255"') +
      input('Date', 'date', 'date', event.date, 'required') +
       input('Start time (' + zone + ')', 'startTime', 'time', event.startTime, 'required') +
       input('End time (' + zone + ', optional)', 'endTime', 'time', event.endTime, '') +
       input('Expected attendees', 'attendees', 'number', event.attendees ?? '', 'min="0" max="4294967295" step="1"') +
      '<label class="field"><span>Category</span><select name="category" required>' + options + '</select></label>' +
      '<label class="field field--full"><span>Description</span><textarea name="description" rows="3" maxlength="10000">' +
      escape(event.description || '') + '</textarea></label>' +
      '<div class="field--full"><button type="submit" class="btn btn--secondary">Save event details</button></div>' +
      '</form></details>';
  }

  function render(event) {
    if (event.reviewStatus === 'previously_published') return '';

    var state = event.reviewStatus;
    var needsSubmission = state === 'draft' || state === 'changes_requested';
    var editable = needsSubmission || (state === 'approval_exempt' && event.registrationStatus === 'private');
    var future = event.startTimestamp * 1000 > EP.eventCountdown.now();
    var copy = {
      draft: ['Draft', 'Save your event details, then submit them for campus review.'],
      pending: ['Pending review', 'The event is private while a campus admin reviews it. Withdraw the submission if you need to edit the details.'],
      changes_requested: ['Changes requested', 'Update the event using the feedback below, then resubmit for review.'],
      approved: ['Approved', 'You can open registration when you’re ready to publish.'],
      approval_exempt: ['No approval required', 'This event was created by a verified campus admin.']
    }[state];
    var reviewed = event.reviewedAt
      ? '<p class="muted">Reviewed by ' + escape(event.reviewerName) + ' · ' +
        escape(EP.eventCountdown.formatCampusTime(Date.parse(event.reviewedAt) / 1000)) + '</p>'
      : '';

    return '<section class="card event-control-card" id="eventReview" aria-labelledby="eventReviewTitle">' +
      '<h2 class="section-heading" id="eventReviewTitle" tabindex="-1">Campus review</h2>' +
      '<span class="badge">' + copy[0] + '</span>' +
      '<p class="muted">' + copy[1] + '</p>' + reviewed +
      (event.reviewNote ? '<p class="event-review-feedback">' + escape(event.reviewNote) + '</p>' : '') +
      (editable ? editForm(event) : '') +
       (needsSubmission && future ? '<button type="button" class="btn btn--secondary" data-review-submit="true">' +
        (state === 'changes_requested' ? 'Resubmit for review' : 'Submit for review') + '</button>' : '') +
       (needsSubmission && !future ? '<p class="muted">Set a future start time before submitting for review.</p>' : '') +
      (state === 'pending' ? '<button type="button" class="btn btn--secondary" data-review-submit="false">Withdraw submission</button>' : '') +
      '</section>';
  }

  function init(root, event) {
    async function save(button, action, message) {
      button.disabled = true;
      try {
        await action();
        document.getElementById('eventReviewTitle')?.focus();
        ui.toast(message);
      } catch (error) {
        button.disabled = false;
        ui.toast(error.message, 'warning');
      }
    }

    var form = root.querySelector('form');
    if (form) form.addEventListener('submit', function (submission) {
      submission.preventDefault();
      var details = Object.fromEntries(new FormData(form));
       details.attendees = details.attendees === '' ? null : Number(details.attendees);
      save(form.querySelector('[type="submit"]'), function () {
        return store.saveEventDetails(event.id, event.reviewId, details);
      }, 'Event details saved');
    });

    var reviewButton = root.querySelector('[data-review-submit]');
    if (reviewButton) reviewButton.addEventListener('click', function () {
      var submit = reviewButton.dataset.reviewSubmit === 'true';
      if (submit && form?.closest('details').open) {
        ui.toast('Save your event details or close the editor before submitting.', 'warning');
        return;
      }
      save(reviewButton, function () {
        return store.setReviewSubmitted(event.id, event.reviewId, submit);
      }, submit ? 'Submitted for campus review' : 'Submission withdrawn');
    });
  }

  EP.components = EP.components || {};
  EP.components.eventReview = { render: render, init: init };
})(window);
