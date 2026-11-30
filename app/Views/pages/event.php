<?php
/** Individual event workspace shell. Title, progress and tabs are hydrated from the shared store. */
$tabs = [
    ['id' => 'details', 'label' => 'Details', 'icon' => 'file-text'],
    ['id' => 'planner', 'label' => 'Checker', 'icon' => 'scan-line'],
    ['id' => 'tasks', 'label' => 'Tasks', 'icon' => 'list-todo'],
    ['id' => 'reports', 'label' => 'Reports', 'icon' => 'chart-no-axes-column'],
];
?>
<section class="workspace-head card anim-item" aria-labelledby="workspaceTitle">
  <div class="workspace-head__top">
    <div>
      <a id="workspaceBack" href="<?= esc(parse_url(site_url('events'), PHP_URL_PATH), 'attr') ?>" class="meta-text" style="display:inline-flex;align-items:center;gap:6px;"><i data-lucide="arrow-left" aria-hidden="true"></i> <span>Back to Events</span></a>
      <h1 id="workspaceTitle">Event</h1>
      <div class="workspace-head__meta" id="workspaceMeta"></div>
    </div>
    <div id="workspaceStatus"></div>
  </div>
  <div class="workspace-head__progress" id="workspaceProgress"></div>
  <p class="muted" id="workspaceArchiveNote" hidden>This event is archived. Its records and reports are read-only.</p>
</section>

<nav class="tabs" aria-label="Event sections">
  <?php foreach ($tabs as $section) : ?>
    <a class="tab<?= $tab === $section['id'] ? ' is-active' : '' ?>" href="<?= esc(parse_url(site_url("events/{$eventId}/{$section['id']}"), PHP_URL_PATH), 'attr') ?>"<?= $tab === $section['id'] ? ' aria-current="page"' : '' ?><?= $section['id'] === 'planner' ? ' id="checkerTab" aria-disabled="true" aria-describedby="checkerAvailability"' : '' ?>>
      <i data-lucide="<?= esc($section['icon'], 'attr') ?>" aria-hidden="true"></i><span><?= esc($section['label']) ?></span>
    </a>
  <?php endforeach; ?>
</nav>
<p class="muted checker-availability" id="checkerAvailability" role="status" hidden></p>

<div id="workspacePanel" class="workspace-panel"></div>
