<?php
use App\Models\CampusSchedule;
use App\Models\EventDiscovery;
use App\Models\EventReview;

$selected = $calendar['selected'];
$today = $calendar['today'];
$selectedDate = $selected->format('Y-m-d');
$selectedEvents = $calendar['days'][$selectedDate]['events'];
$dateUrl = static fn (DateTimeImmutable $date): string => site_url('admin/calendar') . '?date=' . $date->format('Y-m-d');
$withinRange = static fn (DateTimeImmutable $date): bool => (int) $date->format('Y') >= 1000 && (int) $date->format('Y') <= 9999;
$labels = [
    'pending' => ['Pending review', 'badge--warning'],
    'approved' => ['Approved · not yet published', 'badge--success'],
    EventReview::EXEMPT => ['No approval required · not yet published', 'badge--success'],
    'published' => ['Published', ''],
];
?>
<header class="page-header">
  <div>
    <span class="eyebrow">Campus administration</span>
    <h1 class="page-title">Campus calendar</h1>
    <p class="page-subtitle">See events under review and events ready to publish. Select a day to check its schedule and venue overlaps.</p>
  </div>
</header>

<div class="calendar-toolbar">
  <div class="calendar-title"><h2><?= esc($selected->format('F Y')) ?></h2></div>
  <div class="calendar-controls">
    <?php if ($withinRange($calendar['previous'])): ?>
      <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($calendar['previous']), 'attr') ?>" aria-label="Previous month">‹</a>
    <?php endif; ?>
    <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($today), 'attr') ?>">Today</a>
    <?php if ($withinRange($calendar['next'])): ?>
      <a class="btn btn--secondary btn--sm" href="<?= esc($dateUrl($calendar['next']), 'attr') ?>" aria-label="Next month">›</a>
    <?php endif; ?>
  </div>
</div>

<div class="admin-calendar-legend" aria-label="Calendar status labels">
  <?php foreach ($labels as [$label, $class]): ?>
    <span class="badge <?= esc($class, 'attr') ?>"><?= esc($label) ?></span>
  <?php endforeach; ?>
  <span class="badge badge--warning">! Venue overlap</span>
</div>

<div class="calendar-grid admin-calendar-grid">
  <?php foreach (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as $weekday): ?>
    <div class="calendar-weekday"><?= $weekday ?></div>
  <?php endforeach; ?>
  <?php foreach ($calendar['days'] as $iso => ['date' => $day, 'events' => $events]): ?>
    <?php if (! $withinRange($day)): ?>
      <div class="calendar-day is-muted" aria-hidden="true"><?= esc($day->format('j')) ?></div>
      <?php continue; ?>
    <?php endif; ?>
    <?php
    $active = $iso === $selectedDate;
    $overlap = false;
    foreach ($events as $event) {
        if (isset($conflictsByEvent[$event['event_id']])) {
            $overlap = true;
            break;
        }
    }
    $classes = 'calendar-day' . ($active ? ' is-selected' : '')
        . ($iso === $today->format('Y-m-d') ? ' is-today' : '')
        . ($day->format('m') !== $selected->format('m') ? ' is-muted' : '');
    $count = count($events);
    $label = $day->format('F j, Y') . ", {$count} " . ($count === 1 ? 'event' : 'events') . ($overlap ? ', venue overlap' : '');
    ?>
    <a class="<?= $classes ?>" href="<?= esc($dateUrl($day) . '#admin-day', 'attr') ?>" aria-label="<?= esc($label, 'attr') ?>"<?= $active ? ' aria-current="date"' : '' ?>>
      <span class="admin-calendar-day__header">
        <span class="calendar-day__num"><?= esc($day->format('j')) ?></span>
        <?php if ($overlap): ?><span class="admin-calendar-day__alert" aria-hidden="true">!</span><?php endif; ?>
      </span>
      <?php foreach (array_slice($events, 0, 2) as $event): ?>
        <span class="calendar-day__tag admin-calendar-day__tag--<?= esc($event['schedule_status'], 'attr') ?>"><?= esc($event['title']) ?></span>
      <?php endforeach; ?>
      <?php if ($count > 2): ?><span class="calendar-day__more">+<?= $count - 2 ?> more</span><?php endif; ?>
      <?php if ($count): ?><span class="admin-calendar-day__count" aria-hidden="true"><?= $count ?></span><?php endif; ?>
    </a>
  <?php endforeach; ?>
</div>

<section class="card admin-section admin-day" id="admin-day" aria-labelledby="adminDayTitle">
  <div class="admin-section__heading">
    <div>
      <span class="section-mini-title">Selected date · <?= esc(config('App')->appTimezone) ?></span>
      <h2 class="section-heading" id="adminDayTitle"><?= esc($selected->format('F j, Y')) ?></h2>
    </div>
    <span class="badge"><?= count($selectedEvents) ?> <?= count($selectedEvents) === 1 ? 'event' : 'events' ?></span>
  </div>
  <?php if (! $selectedEvents): ?>
    <p class="muted">No proposed or approved events on this date.</p>
  <?php endif; ?>
  <?php foreach ($selectedEvents as $event): ?>
    <?php [$label, $class] = $labels[$event['schedule_status']]; ?>
    <article class="admin-agenda-event">
      <div class="admin-section__heading">
        <div>
          <h3><?= esc($event['title']) ?></h3>
          <div class="meta-text"><?= esc(CampusSchedule::timeLabel($event) . ' · ' . $event['venue']) ?></div>
          <div class="meta-text"><?= esc($event['organizer']) ?></div>
        </div>
        <span class="badge <?= esc($class, 'attr') ?>"><?= esc($label) ?></span>
      </div>
      <?= view('components/admin_conflicts', ['conflicts' => $conflictsByEvent[$event['event_id']] ?? []], ['saveData' => false]) ?>
      <?php if ($event['schedule_status'] === 'pending' && (int) $event['organizer_id'] !== $reviewerId && ! EventDiscovery::hasStarted($event)): ?>
        <a class="admin-text-link" href="<?= esc(site_url('admin/reviews') . '#review-' . $event['review_id'], 'attr') ?>">Review event</a>
      <?php elseif ($event['schedule_status'] === 'published'): ?>
        <a class="admin-text-link" href="<?= esc(site_url('events/' . $event['event_id'] . '/info'), 'attr') ?>">Public event details</a>
      <?php endif; ?>
    </article>
  <?php endforeach; ?>
</section>
