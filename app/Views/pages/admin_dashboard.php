<?php use App\Models\CampusSchedule; ?>
<header class="page-header">
  <div>
    <span class="eyebrow">Campus administration</span>
    <h1 class="page-title">Dashboard</h1>
    <p class="page-subtitle">Review proposed events and see what’s booked across campus.</p>
  </div>
</header>

<section class="card admin-section" aria-labelledby="adminPendingTitle">
  <div class="admin-section__heading">
    <div>
      <h2 class="section-heading" id="adminPendingTitle">Needs your review</h2>
      <p class="muted"><?= $pendingCount ?> upcoming <?= $pendingCount === 1 ? 'submission' : 'submissions' ?></p>
    </div>
    <a class="btn btn--secondary btn--sm" href="<?= esc(site_url('admin/reviews'), 'attr') ?>">Open review queue</a>
  </div>
  <?php if (! $submissions): ?>
    <p class="muted">You’re caught up. New submissions will appear here.</p>
  <?php endif; ?>
  <?php foreach ($submissions as $submission): ?>
    <div class="admin-list-row">
      <div>
        <strong><?= esc($submission['title']) ?></strong>
        <div class="meta-text"><?= esc((new DateTimeImmutable($submission['date']))->format('M j, Y') . ' · ' . CampusSchedule::timeLabel($submission)) ?></div>
        <div class="meta-text"><?= esc($submission['venue'] . ' · ' . $submission['organizer']) ?></div>
      </div>
      <a class="btn btn--primary btn--sm" href="<?= esc(site_url('admin/reviews') . '#review-' . $submission['review_id'], 'attr') ?>" aria-label="<?= esc('Review event: ' . $submission['title'], 'attr') ?>">Review event</a>
    </div>
  <?php endforeach; ?>
</section>

<div class="admin-dashboard-columns">
  <section class="card admin-section" aria-labelledby="adminConflictsTitle">
    <div class="admin-section__heading">
      <h2 class="section-heading" id="adminConflictsTitle">Upcoming venue conflicts</h2>
    </div>
    <?php if (! $conflicts): ?>
      <p class="muted">No upcoming venue overlaps found.</p>
    <?php endif; ?>
    <?php foreach ($conflicts as [$first, $second]): ?>
      <div class="admin-list-row">
        <div>
          <strong><?= esc($first['venue']) ?></strong>
          <div class="meta-text"><?= esc((new DateTimeImmutable($first['date']))->format('M j, Y')) ?></div>
          <ul class="admin-conflict-pair">
            <li><?= esc($first['title'] . ' · ' . CampusSchedule::timeLabel($first)) ?></li>
            <li><?= esc($second['title'] . ' · ' . CampusSchedule::timeLabel($second)) ?></li>
          </ul>
          <a class="admin-text-link" href="<?= esc(site_url('admin/calendar') . '?date=' . $first['date'] . '#admin-day', 'attr') ?>">See date on calendar</a>
        </div>
      </div>
    <?php endforeach; ?>
  </section>

  <section class="card admin-section" aria-labelledby="adminWeekTitle">
    <div class="admin-section__heading">
      <h2 class="section-heading" id="adminWeekTitle">This week’s events ready to publish or already published</h2>
    </div>
    <?php if (! $approved): ?>
      <p class="muted">No events ready to publish or already published this week.</p>
    <?php endif; ?>
    <?php foreach ($approved as $event): ?>
      <div class="admin-list-row">
        <div>
          <strong><?= esc($event['title']) ?></strong>
          <div class="meta-text"><?= esc((new DateTimeImmutable($event['date']))->format('D, M j') . ' · ' . CampusSchedule::timeLabel($event)) ?></div>
          <div class="meta-text"><?= esc($event['venue']) ?></div>
        </div>
        <span class="badge<?= $event['schedule_status'] === 'published' ? '' : ' badge--success' ?>"><?= match ($event['schedule_status']) {
          'approved' => 'Approved',
          'published' => 'Published',
          default => 'No approval required',
        } ?></span>
      </div>
    <?php endforeach; ?>
  </section>
</div>
