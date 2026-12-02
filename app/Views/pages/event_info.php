<?php
$id = $publicEvent['id'];
$formatTime = static fn (string $time): string => DateTimeImmutable::createFromFormat('H:i', $time)->format('g:i A');
$time = $formatTime($publicEvent['startTime']);
if ($publicEvent['endTime'] !== '') {
    $time .= ' – ' . $formatTime($publicEvent['endTime']);
}
?>
<section class="card" aria-labelledby="eventInfoTitle">
  <a href="<?= esc(parse_url(site_url('events'), PHP_URL_PATH), 'attr') ?>">Back to Events</a>
  <div style="margin-top: 16px;">
    <span class="eyebrow"><?= esc($publicEvent['category']) ?></span>
    <?php if ($publicEvent['archived']): ?><span class="badge badge--quiet">Archived</span><?php endif; ?>
    <?php if ($publicEvent['inProgress']): ?><span class="badge badge--warning">In progress</span><?php endif; ?>
    <h1 id="eventInfoTitle"><?= esc($publicEvent['title']) ?></h1>
    <p><?= nl2br(esc($publicEvent['description'] ?: 'No description provided.')) ?></p>
  </div>
  <dl class="info-list" style="margin: 16px 0;">
    <div class="info-list__row"><dt>Date</dt><dd><?= esc((new DateTimeImmutable($publicEvent['date']))->format('F j, Y')) ?></dd></div>
    <div class="info-list__row">
      <dt>Time</dt>
      <dd class="event-info__time">
        <?= esc($time . ' (' . config('App')->appTimezone . ')') ?>
        <?php if ($publicEvent['hasApproval'] && ! $publicEvent['archived']): ?>
          <span class="badge badge--quiet tabular-nums" data-event-start="<?= esc((string) $publicEvent['startTimestamp'], 'attr') ?>" hidden></span>
        <?php endif; ?>
        <?php if ($publicEvent['approvedAt'] !== null): ?>
          <span class="meta-text" data-event-approved="<?= esc((string) $publicEvent['approvedAt'], 'attr') ?>" hidden></span>
        <?php endif; ?>
      </dd>
    </div>
    <div class="info-list__row"><dt>Venue</dt><dd><?= esc($publicEvent['venue']) ?></dd></div>
  </dl>
  <?php if ($registrationError): ?>
    <p class="account-form__error" role="alert"><?= esc($registrationError) ?></p>
  <?php endif; ?>
  <?php if ($alreadyRegistered): ?>
    <p class="badge badge--success" role="status">You’re registered</p>
    <?php if ($ticketSent === true): ?>
      <p>We sent a QR ticket to your verified email.</p>
    <?php elseif ($ticketSent === false): ?>
      <p>You’re registered, but we couldn’t email your QR ticket.</p>
    <?php endif; ?>
    <?php if (! $publicEvent['archived']): ?><p>If you don’t have your QR code, give the organizer your name at check-in.</p><?php endif; ?>
  <?php elseif (! $publicEvent['registrationOpen']): ?>
    <p class="badge">Registration closed</p>
  <?php elseif (! $workspaceAccess): ?>
    <?= view('components/event_registration', ['event' => $publicEvent, 'currentUser' => $currentUser], ['saveData' => false]) ?>
  <?php endif; ?>
  <?php if ($workspaceAccess): ?>
    <a class="btn btn--secondary" href="<?= esc(parse_url(site_url("events/{$id}/details"), PHP_URL_PATH), 'attr') ?>">View Event</a>
  <?php endif; ?>
</section>
