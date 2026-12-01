<?php
use App\Models\CampusSchedule;

$timezone = config('App')->appTimezone;
?>
<section aria-labelledby="reviewQueueTitle">
  <header class="page-header">
    <div>
      <span class="eyebrow">Campus administration</span>
      <h1 class="page-title" id="reviewQueueTitle">Event review queue</h1>
      <p class="page-subtitle">Review upcoming submissions. Venue warnings help you decide; the organizer opens registration after approval.</p>
    </div>
  </header>

  <?php if ($reviewError): ?>
    <p class="card admin-notice account-form__error" role="alert"><?= esc($reviewError) ?></p>
  <?php endif; ?>
  <?php if ($reviewNotice): ?>
    <p class="card admin-notice" role="status"><?= esc($reviewNotice) ?></p>
  <?php endif; ?>
  <?php if ($submissions === []): ?>
    <div class="card empty-state">
      <strong>No upcoming events to review</strong>
      <p>Organizers’ submissions will appear here.</p>
    </div>
  <?php endif; ?>

  <?php foreach ($submissions as $submission): ?>
    <?php $reviewId = esc((string) $submission['review_id'], 'attr'); ?>
    <article class="card event-control-card admin-review-card" id="review-<?= $reviewId ?>" aria-labelledby="review-title-<?= $reviewId ?>">
      <span class="badge badge--warning">Pending review</span>
      <h2 class="section-heading" id="review-title-<?= $reviewId ?>"><?= esc($submission['title']) ?></h2>
      <p class="muted"><?= nl2br(esc($submission['description'] ?: 'No description provided.')) ?></p>

      <dl class="info-list">
        <div class="info-list__row"><dt>Organizer</dt><dd><?= esc($submission['organizer']) ?></dd></div>
        <div class="info-list__row"><dt>Category</dt><dd><?= esc($submission['category']) ?></dd></div>
        <div class="info-list__row"><dt>When</dt><dd><?= esc((new DateTimeImmutable($submission['date']))->format('F j, Y') . ' · ' . CampusSchedule::timeLabel($submission) . ' (' . $timezone . ')') ?></dd></div>
        <div class="info-list__row"><dt>Venue</dt><dd><?= esc($submission['venue']) ?></dd></div>
        <div class="info-list__row"><dt>Expected attendees</dt><dd><?= esc((string) ($submission['attendees'] ?? 'Not specified')) ?></dd></div>
      </dl>

      <?= view('components/admin_conflicts', ['conflicts' => $conflictsByEvent[$submission['event_id']] ?? []], ['saveData' => false]) ?>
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
</section>
