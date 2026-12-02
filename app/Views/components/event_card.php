<?php
$workspaceAccess = $event['workspaceAccess'];
$destination = $workspaceAccess ? 'details' : 'info';
$url = parse_url(site_url("events/{$event['id']}/{$destination}"), PHP_URL_PATH);
$starts = new DateTimeImmutable($event['date'] . ' ' . $event['startTime']);
$statusClass = match ($event['status']) {
    'Confirmed', 'Completed' => 'badge--success',
    'In Progress', 'In progress' => 'badge--warning',
    default => '',
};
?>
<article class="card event-card<?= $workspaceAccess ? ' card-interactive' : '' ?>"<?php if ($workspaceAccess): ?> data-event-card="<?= esc($event['id'], 'attr') ?>"<?php endif; ?>>
  <div class="event-card__top">
    <div>
      <span class="badge"><?= esc($event['category'] ?: 'Other') ?></span>
      <?php if ($workspaceAccess && $currentUser): ?>
        <?php if ($currentUser['id'] === $event['createdByUserId']): ?>
          <span class="badge badge--success">Organizer</span>
        <?php else: ?>
          <span class="badge">Collaborating · <?= esc($currentUser['name']) ?></span>
        <?php endif; ?>
      <?php endif; ?>
      <h2 class="event-card__title"><?= esc($event['title']) ?></h2>
    </div>
    <span class="badge <?= ! empty($event['archived']) ? 'badge--quiet' : $statusClass ?>"><?= esc(! empty($event['archived']) ? 'Archived' : $event['status']) ?></span>
  </div>
  <p class="event-card__desc"><?= esc($event['description'] ?: 'No description provided.') ?></p>
  <div class="event-card__meta">
    <span class="event-card__meta-item"><i data-lucide="calendar" aria-hidden="true"></i><?= esc($starts->format('M d · h:i A')) ?></span>
    <span class="event-card__meta-item"><i data-lucide="map-pin" aria-hidden="true"></i><?= esc($event['venue'] ?: 'Venue TBA') ?></span>
    <?php if ($workspaceAccess): ?>
      <span class="event-card__meta-item"><i data-lucide="users" aria-hidden="true"></i><?= $event['attendees'] === null ? 'Expected attendees not specified' : (int) $event['attendees'] . ' expected attendees' ?></span>
      <span class="event-card__meta-item"><i data-lucide="wallet" aria-hidden="true"></i>₱<?= number_format($event['budgetCents'] / 100, $event['budgetCents'] % 100 ? 2 : 0) ?></span>
    <?php endif; ?>
  </div>
  <?php if ($workspaceAccess): ?>
    <div class="event-card__progress">
      <div>
        <div class="progress-track"><div class="progress-fill" style="width:<?= $event['progress'] ?>%"></div></div>
        <div class="event-card__progress-row"><span>Planning progress</span><span><?= $event['progress'] ?>%</span></div>
      </div>
      <div>
        <div class="progress-track"><div class="progress-fill" style="width:<?= $event['taskCount'] ? round(100 * $event['tasksDone'] / $event['taskCount']) : 0 ?>%"></div></div>
        <div class="event-card__progress-row"><span>Task completion</span><span><?= $event['tasksDone'] ?>/<?= $event['taskCount'] ?></span></div>
      </div>
    </div>
  <?php endif; ?>
  <div class="event-card__foot">
    <?php if (! empty($event['registered'])): ?><span class="badge badge--success">You’re registered</span><?php endif; ?>
    <?php if ($workspaceAccess): ?><span class="meta-text"><?= ! empty($event['archived']) ? 'View saved requirements, tasks and reports.' : 'Manage requirements, tasks and reports inside the event.' ?></span><?php endif; ?>
    <a class="btn btn--secondary btn--sm" href="<?= esc($url, 'attr') ?>"><?= $workspaceAccess ? 'View Event' : (! empty($event['registrationOpen']) && empty($event['registered']) ? 'Details &amp; Register' : 'Event details') ?> <i data-lucide="arrow-right" aria-hidden="true"></i></a>
  </div>
</article>
