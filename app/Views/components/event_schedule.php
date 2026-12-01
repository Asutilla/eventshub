<section class="card timeline-card anim-item" aria-labelledby="scheduleHeading">
  <div class="card__header">
    <div class="card__title-group">
      <span class="eyebrow">Schedule</span>
      <h2 class="section-heading" id="scheduleHeading">Campus event schedule</h2>
      <p class="card__subtitle">Select a milestone to inspect its details.</p>
    </div>
    <a class="btn btn--ghost btn--sm" href="<?= esc(parse_url(site_url('calendar'), PHP_URL_PATH), 'attr') ?>"><i data-lucide="calendar" aria-hidden="true"></i><span>Calendar</span></a>
  </div>

  <?php if ($selected === null): ?>
    <div class="empty-state">
      <i data-lucide="calendar-x" aria-hidden="true"></i><strong>No upcoming events yet</strong>
      <p>Create an event and it will appear here automatically.</p>
      <button type="button" class="btn btn--primary btn--sm" data-open-wizard>Create an Event</button>
    </div>
  <?php else: ?>
    <div class="timeline-viewport" tabindex="0" aria-label="Campus event schedule, scroll horizontally for more">
      <div class="timeline-track">
        <?php foreach ($upcoming as $index => $event): ?>
          <?php
          $id = $event['id'];
          $starts = new DateTimeImmutable($event['date'] . ' ' . $event['startTime']);
          $active = $selected['id'] === $id;
          $url = parse_url(site_url('home'), PHP_URL_PATH) . "?milestone={$id}#milestone-{$id}";
          ?>
          <div id="milestone-<?= esc($id, 'attr') ?>" class="timeline-item<?= $active ? ' is-selected' : '' ?>">
            <div class="timeline-item__top">
              <a class="timeline-dot" href="<?= esc($url, 'attr') ?>" aria-label="Select milestone <?= $index + 1 ?>"<?= $active ? ' aria-current="true"' : '' ?>></a>
              <span class="timeline-item__date"><?= esc($starts->format('M d')) ?></span>
            </div>
            <a class="timeline-event" href="<?= esc($url, 'attr') ?>">
              <span class="timeline-event__time"><?= esc($starts->format('h:i A')) ?></span>
              <span class="timeline-event__title"><?= esc($event['title']) ?></span>
              <?php if (! empty($event['inProgress'])): ?><span class="badge badge--warning">In progress</span><?php endif; ?>
              <span class="timeline-event__foot">
                <span><i data-lucide="map-pin" aria-hidden="true"></i><?= esc($event['venue'] ?: 'Venue TBA') ?></span>
                <?php if ($event['workspaceAccess']): ?>
                  <span class="tabular-nums"><i data-lucide="users" aria-hidden="true"></i><?= esc((string) ($event['attendees'] ?? 'Not specified')) ?></span>
                <?php endif; ?>
              </span>
            </a>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
    <div class="timeline-summary" id="timelineSummaryBar">
      <span>Selected: <strong><?= esc($selected['title']) ?></strong><?php if ($selected['workspaceAccess']): ?> · <?= esc($selected['status']) ?><?php endif; ?></span>
      <?php if ($selected['workspaceAccess']): ?>
        <span class="tabular-nums">Budget ₱<?= number_format($selected['budgetCents'] / 100, $selected['budgetCents'] % 100 ? 2 : 0) ?></span>
      <?php else: ?>
        <a href="<?= esc(parse_url(site_url("events/{$selected['id']}/info"), PHP_URL_PATH), 'attr') ?>"><?= $selected['registrationOpen'] && empty($selected['registered']) ? 'Details &amp; Register' : 'Event details' ?></a>
      <?php endif; ?>
    </div>
  <?php endif; ?>
</section>
