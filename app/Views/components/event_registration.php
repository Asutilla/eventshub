<?php if ($currentUser): ?>
  <form method="post" action="<?= esc(parse_url(site_url("events/{$eventId}/register"), PHP_URL_PATH), 'attr') ?>">
    <?= csrf_field() ?>
    <button class="btn btn--primary" type="submit">Register</button>
  </form>
<?php else: ?>
  <a class="btn btn--primary" href="<?= esc(parse_url(site_url('account'), PHP_URL_PATH) . '?register=' . $eventId, 'attr') ?>">Sign in to register</a>
<?php endif; ?>
