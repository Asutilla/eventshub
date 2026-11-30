<?php
$eventsUrl = parse_url(site_url('events'), PHP_URL_PATH);
$archived = $listing['archived'];
?>
<div class="page-header">
  <div>
    <span class="eyebrow">Events</span>
    <h1 class="page-title">Events</h1>
    <p class="page-subtitle"><?= $archived ? 'Review archived events and their reports.' : 'Browse your events and open a workspace for planning, tasks and reports.' ?></p>
  </div>
  <div class="page-header__actions">
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<?php if ($currentUser): ?>
  <nav class="tabs" aria-label="Event lists">
    <a class="tab<?= $archived ? '' : ' is-active' ?>" href="<?= esc($eventsUrl, 'attr') ?>"<?= $archived ? '' : ' aria-current="page"' ?>>Active</a>
    <a class="tab<?= $archived ? ' is-active' : '' ?>" href="<?= esc($eventsUrl . '?view=archived', 'attr') ?>"<?= $archived ? ' aria-current="page"' : '' ?>>Archived</a>
  </nav>
<?php endif; ?>

<form class="toolbar" method="get" action="<?= esc($eventsUrl, 'attr') ?>">
  <?php if ($archived): ?><input type="hidden" name="view" value="archived"><?php endif; ?>
  <div class="search-field">
    <i data-lucide="search" aria-hidden="true"></i>
    <input type="search" name="q" value="<?= esc($listing['filters']['q'], 'attr') ?>" placeholder="Search events or venues…" aria-label="Search events">
  </div>
  <?php if (! $archived): ?>
    <select class="select-field" name="status" aria-label="Filter by status">
      <option value="">All statuses</option>
      <?php foreach ($listing['statuses'] as $status): ?>
        <option <?= $listing['filters']['status'] === $status ? 'selected' : '' ?>><?= esc($status) ?></option>
      <?php endforeach; ?>
    </select>
  <?php endif; ?>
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
        ? 'After an event ends, its organizer can archive it from Event Details.' : 'Try a different search term or clear the filters.' ?></p></div>
<?php else: ?>
  <div class="events-grid">
    <?php foreach ($listing['events'] as $event): ?>
      <?= view('components/event_card', ['event' => $event, 'currentUser' => $currentUser]) ?>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
