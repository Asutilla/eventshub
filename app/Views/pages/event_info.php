<?php
$id = $publicEvent['id'];
$formatTime = static fn (string $time): string => DateTimeImmutable::createFromFormat('H:i', $time)->format('g:i A');
$time = $formatTime($publicEvent['startTime']);
if ($publicEvent['endTime'] !== '') {
    $time .= ' – ' . $formatTime($publicEvent['endTime']);
}
?>
<section class="card" aria-labelledby="eventInfoTitle">
  <a href="<?= esc(parse_url(base_url('events'), PHP_URL_PATH), 'attr') ?>" data-route="events">Back to Events</a>
  <div style="margin-top: 16px;">
    <span class="eyebrow"><?= esc($publicEvent['category']) ?></span>
    <h1 id="eventInfoTitle"><?= esc($publicEvent['title']) ?></h1>
    <p><?= nl2br(esc($publicEvent['description'] ?: 'No description provided.')) ?></p>
  </div>
  <dl class="info-list" style="margin: 16px 0;">
    <div class="info-list__row"><dt>Date</dt><dd><?= esc((new DateTimeImmutable($publicEvent['date']))->format('F j, Y')) ?></dd></div>
    <div class="info-list__row"><dt>Time</dt><dd><?= esc($time . ' (' . config('App')->appTimezone . ')') ?></dd></div>
    <div class="info-list__row"><dt>Venue</dt><dd><?= esc($publicEvent['venue']) ?></dd></div>
  </dl>
  <?php if ($registrationError): ?>
    <p class="account-form__error" role="alert"><?= esc($registrationError) ?></p>
  <?php endif; ?>
  <?php if ($alreadyRegistered): ?>
    <p class="badge badge--success" role="status">You’re registered</p>
  <?php elseif (! $publicEvent['registrationOpen']): ?>
    <p class="badge">Registration closed</p>
  <?php elseif (! $currentUser): ?>
    <a class="btn btn--primary" href="<?= esc(parse_url(base_url('account'), PHP_URL_PATH) . '#account/register/' . $id, 'attr') ?>">Sign in to register</a>
  <?php elseif (! $workspaceAccess): ?>
    <form method="post" action="<?= esc(parse_url(site_url("events/{$id}/register"), PHP_URL_PATH), 'attr') ?>">
      <?= csrf_field() ?>
      <button class="btn btn--primary" type="submit">Register</button>
    </form>
  <?php endif; ?>
  <?php if ($workspaceAccess): ?>
    <a class="btn btn--secondary" href="<?= esc(parse_url(base_url("events/{$id}/details"), PHP_URL_PATH), 'attr') ?>">View Event</a>
  <?php endif; ?>
</section>
