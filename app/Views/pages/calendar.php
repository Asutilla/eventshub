<?php
$url = parse_url(site_url('calendar'), PHP_URL_PATH);
$selected = $calendar['selected'];
$today = $calendar['today'];
$week = $calendar['week'];
$dateUrl = static fn (DateTimeImmutable $date): string =>
    $url . '?' . http_build_query(['date' => $date->format('Y-m-d'), 'view' => $week ? 'week' : 'month']);
$eventUrl = static fn (array $event): string => parse_url(site_url(
    'events/' . $event['id'] . ($event['workspaceAccess'] ? '/details' : '/info')
), PHP_URL_PATH);
$selectedEvents = $calendar['days'][$selected->format('Y-m-d')]['events'];
?>
<div class="page-header anim-item">
  <div>
    <span class="eyebrow">Calendar</span>
    <h1 class="page-title">Calendar</h1>
    <p class="page-subtitle">Browse campus events by date and open their details.</p>
  </div>
  <div class="page-header__actions">
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<div class="calendar-toolbar anim-item">
  <div class="calendar-title">
    <h2><?= esc($selected->format('F Y')) ?></h2>
    <span class="meta-text">Shared event schedule</span>
  </div>
  <div class="calendar-controls">
    <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($calendar['previous']), 'attr') ?>" aria-label="Previous <?= $week ? 'week' : 'month' ?>"><span aria-hidden="true">‹</span></a>
    <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($today), 'attr') ?>">Today</a>
    <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($calendar['next']), 'attr') ?>" aria-label="Next <?= $week ? 'week' : 'month' ?>"><span aria-hidden="true">›</span></a>
    <form action="<?= esc($url, 'attr') ?>" method="get" class="calendar-controls">
      <input type="hidden" name="date" value="<?= esc($selected->format('Y-m-d'), 'attr') ?>">
      <select class="select-field" name="view" aria-label="Calendar view">
        <option value="month"<?= $week ? '' : ' selected' ?>>Month view</option>
        <option value="week"<?= $week ? ' selected' : '' ?>>Week view</option>
      </select>
      <button type="submit" class="btn btn--secondary btn--sm">Apply</button>
    </form>
  </div>
</div>

<div class="calendar-grid">
  <?php if (! $week): ?>
    <?php foreach (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as $weekday): ?>
      <div class="calendar-weekday"><?= $weekday ?></div>
    <?php endforeach; ?>
  <?php endif; ?>
  <?php foreach ($calendar['days'] as $iso => ['date' => $day, 'events' => $events]): ?>
    <?php
    $isSelected = $iso === $selected->format('Y-m-d');
    $classes = 'calendar-day'
        . (! $week && $day->format('m') !== $selected->format('m') ? ' is-muted' : '')
        . ($iso === $today->format('Y-m-d') ? ' is-today' : '')
        . ($isSelected ? ' is-selected' : '')
        . ($events ? ' calendar-day--has-event' : '');
    ?>
    <?php if ($week): ?>
      <div class="<?= $classes ?>">
        <a class="calendar-day__num" href="<?= esc($dateUrl($day), 'attr') ?>"<?= $isSelected ? ' aria-current="date"' : '' ?>><?= esc($day->format('M d')) ?></a>
        <?php foreach ($events as $event): ?>
          <a class="calendar-day__tag" href="<?= esc($eventUrl($event), 'attr') ?>"><?= ! empty($event['inProgress']) ? 'In progress · ' : '' ?><?= esc($event['title']) ?></a>
        <?php endforeach; ?>
        <?php if (! $events): ?><span class="calendar-day__more">No events</span><?php endif; ?>
      </div>
    <?php else: ?>
      <a class="<?= $classes ?>" href="<?= esc($dateUrl($day), 'attr') ?>" aria-label="<?= esc($day->format('F j, Y') . ', ' . count($events) . ' events', 'attr') ?>"<?= $isSelected ? ' aria-current="date"' : '' ?>>
        <span class="calendar-day__num"><?= esc($day->format('j')) ?></span>
        <?php foreach (array_slice($events, 0, 2) as $event): ?>
          <span class="calendar-day__tag"><?= ! empty($event['inProgress']) ? 'In progress · ' : '' ?><?= esc($event['title']) ?></span>
        <?php endforeach; ?>
        <?php if (count($events) > 2): ?><span class="calendar-day__more">+<?= count($events) - 2 ?> more</span><?php endif; ?>
      </a>
    <?php endif; ?>
  <?php endforeach; ?>
</div>

<section class="card selected-date-panel anim-item">
  <div class="selected-date-panel__head">
    <div><span class="section-mini-title">Selected date</span><h2 class="section-heading"><?= esc($selected->format('F j, Y')) ?></h2></div>
    <span class="badge"><?= count($selectedEvents) ?> <?= count($selectedEvents) === 1 ? 'event' : 'events' ?></span>
  </div>
  <?php if ($selectedEvents): ?>
    <div class="selected-date-events">
      <?php foreach ($selectedEvents as $event): ?>
        <?php $starts = new DateTimeImmutable($event['date'] . ' ' . $event['startTime']); ?>
        <div class="selected-event-row">
          <div>
            <strong><?= esc($event['title']) ?></strong>
            <div class="meta-text"><?= esc($starts->format('h:i A')) ?> · <?= esc($event['venue'] ?: 'Venue TBA') ?></div>
            <?php if (! empty($event['inProgress'])): ?><span class="badge badge--warning">In progress</span><?php endif; ?>
            <?php if (! empty($event['registered'])): ?><span class="badge badge--success">You’re registered</span><?php endif; ?>
          </div>
          <a class="btn btn--secondary btn--sm" href="<?= esc($eventUrl($event), 'attr') ?>"><?= $event['workspaceAccess'] ? 'Open Event' : (! empty($event['registrationOpen']) && empty($event['registered']) ? 'Details &amp; Register' : 'Event details') ?></a>
        </div>
      <?php endforeach; ?>
    </div>
  <?php else: ?>
    <div class="empty-state"><i data-lucide="calendar" aria-hidden="true"></i><strong>No events on this date</strong><p>Select another date or create a new event.</p></div>
  <?php endif; ?>
</section>
