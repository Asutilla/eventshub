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
      <a href="<?= esc(parse_url(site_url('events'), PHP_URL_PATH), 'attr') ?>" class="meta-text" style="display:inline-flex;align-items:center;gap:6px;"><i data-lucide="arrow-left" aria-hidden="true"></i> Back to Events</a>
      <h1 id="workspaceTitle">Event</h1>
      <div class="workspace-head__meta" id="workspaceMeta"></div>
    </div>
    <div id="workspaceStatus"></div>
  </div>
  <div class="workspace-head__progress" id="workspaceProgress"></div>
</section>

<nav class="tabs" role="tablist" aria-label="Event sections">
  <?php foreach ($tabs as $tab) : ?>
    <button type="button" class="tab" role="tab" aria-selected="false" data-event-tab="<?= esc($tab['id'], 'attr') ?>">
      <i data-lucide="<?= esc($tab['icon'], 'attr') ?>" aria-hidden="true"></i><span><?= esc($tab['label']) ?></span>
    </button>
  <?php endforeach; ?>
</nav>

<div id="workspacePanel" class="workspace-panel" role="tabpanel"></div>
<div id="aiMount"></div>
