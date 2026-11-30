<?php
$url = site_url('admin/analytics');
$formatDate = static fn (string $date): string => (new DateTimeImmutable($date))->format('M j, Y');
$formatRate = static fn (int $checkIns, int $registrations): string => $registrations === 0
    ? '—'
    : rtrim(rtrim(number_format(100 * $checkIns / $registrations, 1), '0'), '.') . '%';
?>
<header class="page-header">
  <div>
    <span class="eyebrow">Analytics</span>
    <h1 class="page-title">Attendance</h1>
    <p class="page-subtitle">Compare event sign-ups and check-ins across campus.</p>
  </div>
</header>

<section class="card admin-section" aria-labelledby="attendanceRangeTitle">
  <h2 class="section-heading" id="attendanceRangeTitle">Event date range</h2>
  <form class="account-form admin-attendance-filter" method="get" action="<?= esc($url, 'attr') ?>"<?= $rangeError !== null ? ' aria-describedby="attendanceRangeError"' : '' ?>>
    <label>Start date
      <input type="date" name="from" min="1000-01-01" max="9999-12-31" value="<?= esc($from, 'attr') ?>" required>
    </label>
    <label>End date
      <input type="date" name="through" min="1000-01-01" max="9999-12-31" value="<?= esc($through, 'attr') ?>" required>
    </label>
    <div class="admin-attendance-filter__actions">
      <button class="btn btn--primary" type="submit">Apply dates</button>
      <a class="btn btn--secondary" href="<?= esc($url, 'attr') ?>">This month</a>
    </div>
    <?php if ($rangeError !== null): ?>
      <p class="account-form__error" id="attendanceRangeError" role="alert"><?= esc($rangeError) ?></p>
    <?php endif; ?>
  </form>
</section>

<?php if ($attendance !== null): ?>
  <section class="admin-section" aria-labelledby="attendanceTotalsTitle">
    <div class="admin-section__heading">
      <div>
        <h2 class="section-heading" id="attendanceTotalsTitle">Campus totals</h2>
        <?php $eventCount = count($attendance['completed']); ?>
        <p class="muted"><?= number_format($eventCount) ?> completed <?= $eventCount === 1 ? 'event' : 'events' ?> · <?= esc($formatDate($from) . ' – ' . $formatDate($through)) ?></p>
      </div>
    </div>
    <dl class="admin-attendance-totals">
      <div class="card stat-card">
        <dt class="stat-card__label">Registrations</dt>
        <dd class="stat-card__value"><?= number_format($attendance['registrations']) ?></dd>
      </div>
      <div class="card stat-card">
        <dt class="stat-card__label">Check-ins</dt>
        <dd class="stat-card__value"><?= number_format($attendance['checkIns']) ?></dd>
      </div>
      <div class="card stat-card">
        <dt class="stat-card__label">Attendance rate</dt>
        <dd class="stat-card__value"><?= esc($formatRate($attendance['checkIns'], $attendance['registrations'])) ?></dd>
      </div>
    </dl>
    <p class="meta-text">Attendance rate is recorded check-ins divided by registrations. A person who registers for multiple events counts once per registration.</p>
  </section>

  <section class="card admin-section" aria-labelledby="attendanceEventsTitle">
    <h2 class="section-heading" id="attendanceEventsTitle">Attendance by event</h2>
    <?php if ($attendance['completed'] === []): ?>
      <p class="muted">No completed published events in this date range.</p>
    <?php else: ?>
      <div class="admin-attendance-table" role="region" aria-labelledby="attendanceEventsTitle" tabindex="0">
        <table aria-labelledby="attendanceEventsTitle">
          <thead>
            <tr>
              <th scope="col">Event</th>
              <th scope="col">Registrations</th>
              <th scope="col">Check-ins</th>
              <th scope="col">Attendance rate</th>
            </tr>
          </thead>
          <tbody>
            <?php foreach ($attendance['completed'] as $event): ?>
              <tr>
                <th scope="row">
                  <?= esc($event['title']) ?>
                  <span class="meta-text"><?= esc($formatDate($event['date'])) ?></span>
                  <?php if ($event['registrations'] > 0 && $event['check_ins'] === 0): ?>
                    <span class="meta-text">No check-ins recorded</span>
                  <?php endif; ?>
                </th>
                <td><?= number_format($event['registrations']) ?></td>
                <td><?= number_format($event['check_ins']) ?></td>
                <td><?= esc($formatRate($event['check_ins'], $event['registrations'])) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </section>

  <?php if ($attendance['scheduled'] !== []): ?>
    <section class="card admin-section" aria-labelledby="attendanceScheduledTitle">
      <div class="admin-section__heading">
        <div>
          <h2 class="section-heading" id="attendanceScheduledTitle">Upcoming and in-progress events</h2>
          <p class="muted">Sign-ups only. These events are excluded from the campus totals until their scheduled end.</p>
        </div>
      </div>
      <?php foreach ($attendance['scheduled'] as $event): ?>
        <div class="admin-list-row">
          <div>
            <strong><?= esc($event['title']) ?></strong>
            <div class="meta-text"><?= esc($formatDate($event['date'])) ?></div>
          </div>
          <span class="meta-text"><?= number_format($event['registrations']) ?> <?= $event['registrations'] === 1 ? 'registration' : 'registrations' ?></span>
        </div>
      <?php endforeach; ?>
    </section>
  <?php endif; ?>
<?php endif; ?>
