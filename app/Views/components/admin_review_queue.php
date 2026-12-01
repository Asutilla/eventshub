<?php
use App\Models\CampusSchedule;

$timezone = config('App')->appTimezone;
?>
<?php if ($submissions === []): ?>
  <div class="card empty-state" id="review-queue-empty">
    <strong>No upcoming events to review</strong>
    <p>Organizers’ submissions will appear here.</p>
  </div>
<?php endif; ?>

<?php foreach ($submissions as $submission): ?>
  <?php $reviewId = esc((string) $submission['review_id'], 'attr'); ?>
  <article class="card event-control-card admin-review-card" id="review-<?= $reviewId ?>" aria-labelledby="review-title-<?= $reviewId ?>">
    <div data-review-details>
      <span class="badge badge--warning"><?= $submission['resubmitted'] ? 'Resubmitted' : 'Pending review' ?></span>
      <h2 class="section-heading" id="review-title-<?= $reviewId ?>"><?= esc($submission['title']) ?></h2>
      <dl class="info-list">
        <div class="info-list__row"><dt>Organizer</dt><dd><?= esc($submission['organizer']) ?></dd></div>
        <div class="info-list__row"><dt>Category</dt><dd><?= esc($submission['category']) ?></dd></div>
        <div class="info-list__row"><dt>When</dt><dd><?= esc((new DateTimeImmutable($submission['date']))->format('F j, Y') . ' · ' . CampusSchedule::timeLabel($submission) . ' (' . $timezone . ')') ?></dd></div>
        <div class="info-list__row"><dt>Venue</dt><dd><?= esc($submission['venue']) ?></dd></div>
        <div class="info-list__row"><dt>Expected attendees</dt><dd><?= esc((string) ($submission['attendees'] ?? 'Not specified')) ?></dd></div>
      </dl>

      <?php $conflicts = $conflictsByEvent[$submission['event_id']] ?? []; ?>
      <div class="<?= $conflicts ? 'admin-conflict' : 'meta-text' ?>">
        <strong>Schedule check:</strong>
        <?php if ($conflicts): ?>
          Possible venue overlap at <?= esc($submission['venue']) ?>.
          <ul>
            <?php foreach ($conflicts as $other): ?>
              <li><?= esc($other['title']) ?> · <?= esc(CampusSchedule::timeLabel($other)) ?>
                <?= $other['schedule_status'] === 'pending' ? '(pending proposal)' : '(on the campus schedule)' ?></li>
            <?php endforeach; ?>
          </ul>
        <?php else: ?>
          No venue overlap flagged in the campus schedule.
        <?php endif; ?>
      </div>
    </div>
    <div class="admin-proposal-reader">
      <button hidden type="button" class="btn btn--secondary btn--sm" data-summary-url="<?= esc(site_url('admin/reviews/' . $submission['review_id'] . '/summary'), 'attr') ?>"
        aria-expanded="false" aria-controls="summary-<?= $reviewId ?>">Summarize proposal</button>
      <section hidden class="admin-summary" id="summary-<?= $reviewId ?>" aria-labelledby="summary-title-<?= $reviewId ?>">
        <h3 id="summary-title-<?= $reviewId ?>">AI review summary</h3>
        <p role="status" data-summary-text></p>
      </section>
      <details>
        <summary>View full proposal</summary>
        <p><?= nl2br(esc($submission['description'] ?: 'No description provided.')) ?></p>
      </details>
    </div>
    <form class="event-review-form" method="post" action="<?= esc(site_url('admin/reviews/' . $submission['event_id']), 'attr') ?>">
      <?= csrf_field() ?>
      <input type="hidden" name="reviewId" value="<?= $reviewId ?>">
      <div class="field field--full">
        <label for="review-note-<?= $reviewId ?>">Reason for requesting changes</label>
        <textarea id="review-note-<?= $reviewId ?>" name="note" rows="2" maxlength="1000" required></textarea>
        <small class="muted">Only required when requesting changes. The organizer will see this note.</small>
      </div>
      <div class="field--full event-review-actions">
        <button type="submit" class="btn btn--primary" name="decision" value="approved" formnovalidate>Approve</button>
        <button type="submit" class="btn btn--secondary" name="decision" value="changes_requested">Request changes</button>
      </div>
    </form>
  </article>
<?php endforeach; ?>
