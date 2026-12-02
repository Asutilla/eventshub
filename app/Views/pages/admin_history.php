<header class="page-header">
  <div>
    <span class="eyebrow">Campus Administration</span>
    <h1 class="page-title">Removed events</h1>
    <p class="page-subtitle">Organizers have removed these archived events. Their records remain in campus reports until permanently deleted here.</p>
  </div>
</header>

<?php if ($historyNotice): ?>
  <p class="card admin-notice" role="status"><?= esc($historyNotice) ?></p>
<?php endif; ?>
<?php if ($historyError): ?>
  <p class="card admin-notice account-form__error" role="alert"><?= esc($historyError) ?></p>
<?php endif; ?>

<section class="card admin-section" aria-labelledby="removedEventsTitle">
  <h2 class="section-heading" id="removedEventsTitle">Event history</h2>
  <?php if ($history['events'] === []): ?>
    <p class="muted">No events have been removed from organizers’ archives.</p>
  <?php else: ?>
    <p class="muted"><?= number_format($history['total']) ?> removed <?= $history['total'] === 1 ? 'event' : 'events' ?>. Delete one event at a time.</p>
    <?php foreach ($history['events'] as $event): ?>
      <div class="admin-list-row">
        <div>
          <strong><?= esc($event['title']) ?></strong>
          <div class="meta-text">
            <?= esc((new DateTimeImmutable($event['date']))->format('M j, Y')) ?>
            · <?= esc($event['venue']) ?> · Organizer: <?= esc($event['organizer']) ?>
          </div>
          <div class="meta-text">
            <?= number_format($event['registrations']) ?> registrations · <?= number_format($event['check_ins']) ?> check-ins
          </div>
        </div>
        <form method="post" action="<?= esc(site_url('admin/history/' . $event['id'] . '/purge'), 'attr') ?>"
          data-purge-event data-event-title="<?= esc($event['title'], 'attr') ?>">
          <?= csrf_field() ?>
          <input type="hidden" name="title" value="<?= esc($event['title'], 'attr') ?>">
          <button type="submit" class="btn btn--secondary btn--sm btn--destructive">Delete permanently</button>
        </form>
      </div>
    <?php endforeach; ?>
    <?php if ($history['pages'] > 1): ?>
      <nav class="admin-history-pages" aria-label="Removed event pages">
        <?php if ($history['page'] > 1): ?>
          <a class="btn btn--secondary btn--sm" href="<?= esc(site_url('admin/history') . '?page=' . ($history['page'] - 1), 'attr') ?>">Previous</a>
        <?php endif; ?>
        <span>Page <?= $history['page'] ?> of <?= $history['pages'] ?></span>
        <?php if ($history['page'] < $history['pages']): ?>
          <a class="btn btn--secondary btn--sm" href="<?= esc(site_url('admin/history') . '?page=' . ($history['page'] + 1), 'attr') ?>">Next</a>
        <?php endif; ?>
      </nav>
    <?php endif; ?>
  <?php endif; ?>
</section>
