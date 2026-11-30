<?php
$eventsUrl = parse_url(site_url('events'), PHP_URL_PATH);
$archived = $listing['archived'];
$archiveChoices = array_filter($workspace['events'], static fn (array $event): bool =>
    ! $event['archived'] && $event['createdByUserId'] === ($currentUser['id'] ?? null));
?>
<div class="page-header">
  <div>
    <span class="eyebrow">Events</span>
    <h1 class="page-title">Events</h1>
    <p class="page-subtitle"><?= $archived ? 'Review archived events and their reports.' : 'Browse your events and open a workspace for planning, tasks and reports.' ?></p>
  </div>
  <div class="page-header__actions">
    <?php if ($currentUser): ?>
      <button type="button" class="btn btn--secondary" id="archiveEventPicker" aria-haspopup="dialog" aria-controls="eventArchiveDialog">
        <i data-lucide="archive" aria-hidden="true"></i><span>Archive Event</span>
      </button>
    <?php endif; ?>
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<?php if ($currentUser): ?>
  <nav class="tabs" aria-label="Event lists">
    <a class="tab<?= $archived ? '' : ' is-active' ?>" href="<?= esc($eventsUrl, 'attr') ?>"<?= $archived ? '' : ' aria-current="page"' ?>>Active</a>
    <a class="tab<?= $archived ? ' is-active' : '' ?>" href="<?= esc($eventsUrl . '?view=archived', 'attr') ?>"<?= $archived ? ' aria-current="page"' : '' ?>>Archived</a>
  </nav>
<?php endif; ?>

<?php if ($currentUser): ?>
  <dialog class="event-archive-dialog" id="eventArchiveDialog" aria-labelledby="eventArchiveDialogTitle">
    <h2 id="eventArchiveDialogTitle">Archive an event</h2>
    <?php if ($archiveChoices): ?>
      <p class="muted">Choose one of your events. Archiving closes registration and stops check-ins. Event records and reports are kept.</p>
      <form>
        <label class="field" for="eventArchiveChoice">
          <span>Event to archive</span>
          <select class="select-field" id="eventArchiveChoice" name="event" required autofocus>
            <option value="">Select an event</option>
            <?php foreach ($archiveChoices as $event): ?>
              <option value="<?= esc($event['id'], 'attr') ?>"><?= esc($event['title'] . ' · ' . $event['date'] . ' ' . $event['startTime']) ?></option>
            <?php endforeach; ?>
          </select>
        </label>
        <p class="account-form__error" role="alert" hidden></p>
        <div class="event-archive-dialog__actions">
          <button type="button" class="btn btn--secondary" data-close-archive>Cancel</button>
          <button type="submit" class="btn btn--primary">Archive Event</button>
        </div>
      </form>
    <?php else: ?>
      <p class="muted">You don’t have any active events that you organize. Finished events move to Archived automatically.</p>
      <div class="event-archive-dialog__actions">
        <button type="button" class="btn btn--secondary" data-close-archive autofocus>Close</button>
        <a class="btn btn--primary" href="<?= esc($eventsUrl . '?view=archived', 'attr') ?>">View Archived</a>
      </div>
    <?php endif; ?>
  </dialog>
<?php endif; ?>

<form class="toolbar" method="get" action="<?= esc($eventsUrl, 'attr') ?>">
  <?php if ($archived): ?><input type="hidden" name="view" value="archived"><?php endif; ?>
  <div class="search-field">
    <i data-lucide="search" aria-hidden="true"></i>
    <input type="search" name="q" value="<?= esc($listing['filters']['q'], 'attr') ?>" placeholder="Search events or venues…" aria-label="Search events">
  </div>
  <select class="select-field" name="category" aria-label="Filter by category">
    <option value="">All categories</option>
    <?php foreach ($listing['categories'] as $category): ?>
      <option <?= $listing['filters']['category'] === $category ? 'selected' : '' ?>><?= esc($category) ?></option>
    <?php endforeach; ?>
  </select>
  <select class="select-field" name="sort" aria-label="Sort events">
    <?php foreach (['date', 'title', 'progress', 'budget'] as $sort): ?>
      <option value="<?= $sort ?>" <?= $listing['filters']['sort'] === $sort ? 'selected' : '' ?>>Sort: <?= ucfirst($sort) ?></option>
    <?php endforeach; ?>
  </select>
  <button type="submit" class="btn btn--primary">Apply filters</button>
  <a href="<?= esc($eventsUrl . ($archived ? '?view=archived' : ''), 'attr') ?>" class="btn btn--secondary">Clear filters</a>
</form>

<?php if (! $listing['events']): ?>
  <div class="empty-state"><i data-lucide="search-x" aria-hidden="true"></i><strong><?= $archived ? 'No archived events found' : 'No events found' ?></strong>
    <p><?= $archived && $listing['filters']['q'] === '' && $listing['filters']['category'] === ''
        ? 'Finished events move here automatically. You can also use Archive Event to move one of your events here early.' : 'Try a different search term or clear the filters.' ?></p></div>
<?php else: ?>
  <div class="events-grid">
    <?php foreach ($listing['events'] as $event): ?>
      <?= view('components/event_card', ['event' => $event, 'currentUser' => $currentUser]) ?>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
