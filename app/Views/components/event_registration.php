<?php $eventId = $event['id']; ?>
<?php if ($currentUser): ?>
  <?php
  $dialogId = 'confirm-registration-' . $eventId;
  $timezone = config('App')->appTimezone;
  $start = new DateTimeImmutable($event['date'] . ' ' . $event['startTime'], new DateTimeZone($timezone));
  $zoneLabel = $timezone === 'Asia/Manila' ? 'PHT' : $timezone;
  ?>
  <div data-event-registration>
    <button type="button" class="btn btn--primary" aria-haspopup="dialog" aria-controls="<?= esc($dialogId, 'attr') ?>">Register</button>
    <dialog class="event-registration-dialog" id="<?= esc($dialogId, 'attr') ?>" aria-labelledby="<?= esc($dialogId . '-title', 'attr') ?>" aria-describedby="<?= esc($dialogId . '-details', 'attr') ?>">
      <span class="eyebrow">Confirm your spot</span>
      <h2 id="<?= esc($dialogId . '-title', 'attr') ?>">Register for <?= esc($event['title']) ?>?</h2>
      <div class="event-registration-dialog__details" id="<?= esc($dialogId . '-details', 'attr') ?>">
        <p><i data-lucide="calendar" aria-hidden="true"></i><time datetime="<?= esc($start->format(DATE_ATOM), 'attr') ?>"><?= esc($start->format('F j, Y · g:i A') . ' ' . $zoneLabel) ?></time></p>
        <p><i data-lucide="map-pin" aria-hidden="true"></i><span><?= esc($event['venue'] ?: 'Venue TBA') ?></span></p>
      </div>
      <form class="event-registration-dialog__actions" method="post" action="<?= esc(parse_url(site_url("events/{$eventId}/register"), PHP_URL_PATH), 'attr') ?>">
        <?= csrf_field() ?>
        <button type="button" class="btn btn--secondary" data-cancel-registration autofocus>Cancel</button>
        <button type="submit" class="btn btn--primary">Confirm registration</button>
      </form>
      <p class="request-progress event-registration-dialog__progress" role="status"></p>
    </dialog>
  </div>
<?php else: ?>
  <a class="btn btn--primary" href="<?= esc(parse_url(site_url('account'), PHP_URL_PATH) . '?register=' . $eventId, 'attr') ?>">Sign in to register</a>
<?php endif; ?>
