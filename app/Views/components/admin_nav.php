<div class="card admin-sidebar">
  <span class="section-mini-title">Campus Admin</span>
  <nav class="admin-nav" aria-label="Admin panel">
    <?php foreach ([
        'dashboard' => ['admin', 'Dashboard', 'layout-dashboard'],
        'reviews' => ['admin/reviews', 'Review Queue', 'clipboard-check'],
        'calendar' => ['admin/calendar', 'Campus Calendar', 'calendar-days'],
        'analytics' => ['admin/analytics', 'Analytics', 'chart-no-axes-column'],
        'history' => ['admin/history', 'Removed events', 'archive-x'],
    ] as $section => [$route, $label, $icon]): ?>
      <a href="<?= esc(site_url($route), 'attr') ?>"<?= $adminSection === $section ? ' aria-current="page"' : '' ?>>
        <i data-lucide="<?= esc($icon, 'attr') ?>" aria-hidden="true"></i><span><?= esc($label) ?></span>
      </a>
    <?php endforeach; ?>
  </nav>
  <a class="admin-sidebar__exit" href="<?= esc(site_url('home'), 'attr') ?>"><i data-lucide="arrow-left" aria-hidden="true"></i> Back to EventsHub</a>
</div>
