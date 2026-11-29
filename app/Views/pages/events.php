<?php $eventsUrl = parse_url(site_url('events'), PHP_URL_PATH); ?>
<div class="page-header">
  <div>
    <span class="eyebrow">Events</span>
    <h1 class="page-title">Events</h1>
    <p class="page-subtitle">Browse your events and open a workspace for planning, tasks and reports.</p>
  </div>
  <div class="page-header__actions">
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<form class="toolbar" method="get" action="<?= esc($eventsUrl, 'attr') ?>">
  <div class="search-field">
    <i data-lucide="search" aria-hidden="true"></i>
    <input type="search" name="q" value="<?= esc($listing['filters']['q'], 'attr') ?>" placeholder="Search events or venues…" aria-label="Search events">
  </div>
  <select class="select-field" name="status" aria-label="Filter by status">
    <option value="">All statuses</option>
    <?php foreach ($listing['statuses'] as $status): ?>
      <option <?= $listing['filters']['status'] === $status ? 'selected' : '' ?>><?= esc($status) ?></option>
    <?php endforeach; ?>
  </select>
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
  <a href="<?= esc($eventsUrl, 'attr') ?>" class="btn btn--secondary">Clear filters</a>
</form>

<?php if (! $listing['events']): ?>
  <div class="empty-state"><i data-lucide="search-x" aria-hidden="true"></i><strong>No events found</strong>
    <p>Try a different search term or clear the filters.</p></div>
<?php else: ?>
  <div class="events-grid">
    <?php foreach ($listing['events'] as $event): ?>
      <?= view('components/event_card', ['event' => $event, 'currentUser' => $currentUser]) ?>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
