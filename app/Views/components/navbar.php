<?php $isAdminPanel ??= false; ?>
<header class="topbar<?= $isAdminPanel ? ' topbar--admin' : '' ?>" id="topbar">
  <div class="topbar__inner">

    <a class="brand" href="<?= esc($isAdminPanel ? site_url('admin') : $urls['home'], 'attr') ?>" aria-label="<?= $isAdminPanel ? 'EventsHub — admin dashboard' : 'EventsHub — go to Home' ?>">
      <span class="brand__mark">
        <img src="<?= esc(base_url('images/eventshub-mark.svg'), 'attr') ?>" alt="" width="26" height="26">
      </span>
      <span class="brand__text">
        <span class="brand__name">EventsHub</span>
        <span class="brand__subtitle"><?= $isAdminPanel ? 'Campus Admin' : 'Event planning workspace' ?></span>
      </span>
    </a>

    <?php if (! $isAdminPanel): ?>
    <nav class="nav-pill-wrap" aria-label="Main navigation">
      <div class="nav-pill" id="navPillBar">
        <span class="nav-pill__indicator" id="navPillIndicator" aria-hidden="true"></span>
        <?php foreach (['home' => 'Home', 'events' => 'Events', 'calendar' => 'Calendar', 'about-us' => 'About Us'] as $route => $label): ?>
          <a href="<?= esc($urls[$route], 'attr') ?>" class="nav-link<?= $activePage === $route ? ' is-active' : '' ?>"<?= $activePage === $route ? ' aria-current="page"' : '' ?>><?= $label ?></a>
        <?php endforeach; ?>
      </div>
    </nav>
    <?php endif; ?>

    <div class="topbar__actions">
      <button type="button" class="icon-btn" id="themeToggleBtn" aria-label="Switch to dark mode" aria-pressed="false" title="Toggle light / dark theme">
        <i data-lucide="sun" aria-hidden="true"></i>
      </button>

      <div class="appearance-wrap">
        <button type="button" class="icon-btn" id="appearanceTriggerBtn" aria-label="Appearance settings" aria-haspopup="dialog" aria-expanded="false" aria-controls="appearancePopover" title="Appearance settings">
          <i data-lucide="sliders-horizontal" aria-hidden="true"></i>
        </button>
        <div class="appearance-popover" id="appearancePopover" role="dialog" aria-label="Appearance settings" hidden>
          <div class="appearance-popover__head">
            <span class="appearance-popover__title">Appearance</span>
            <span class="badge badge--quiet" id="appearanceStatusBadge">Glass · medium</span>
          </div>

          <div class="appearance-popover__group">
            <span class="appearance-popover__label">Theme</span>
            <div class="segmented" role="group" aria-label="Theme">
              <button type="button" data-theme-value="light">Light</button>
              <button type="button" data-theme-value="dark">Dark</button>
            </div>
          </div>

          <div class="appearance-popover__group">
            <span class="appearance-popover__label">Surface style</span>
            <div class="segmented" role="group" aria-label="Surface style">
              <button type="button" data-surface-value="classic">Classic</button>
              <button type="button" data-surface-value="hybrid">Hybrid Glass</button>
            </div>
          </div>

          <div class="appearance-popover__group" id="glassIntensityGroup">
            <span class="appearance-popover__label">Glass intensity</span>
            <div class="segmented" role="group" aria-label="Glass intensity">
              <button type="button" data-glass-value="subtle">Subtle</button>
              <button type="button" data-glass-value="medium">Medium</button>
              <button type="button" data-glass-value="strong">Strong</button>
            </div>
          </div>
          <p class="appearance-popover__hint">Preferences are saved on this device.</p>
        </div>
      </div>

      <?php if ($currentUser): ?>
        <?= view('components/notifications') ?>
      <?php endif; ?>
      <div class="account-menu-wrap" id="accountMenuWrap">
        <button type="button" class="avatar-btn" id="avatarBtn" aria-label="Open account" title="Account" aria-haspopup="menu" aria-expanded="false" aria-controls="accountMenu">EH</button>
        <div class="account-menu" id="accountMenu" role="menu" aria-label="Account menu" hidden>
          <a href="<?= esc($urls['account'], 'attr') ?>" role="menuitem"><i data-lucide="user-round"></i><span>My Profile</span></a>
          <?php if (! empty($currentUser['isAdmin'])): ?>
            <a href="<?= esc(site_url('admin'), 'attr') ?>" role="menuitem"><i data-lucide="layout-dashboard"></i><span>Admin Panel</span></a>
          <?php endif; ?>
          <button type="button" role="menuitem" data-account-menu-action="logout"><i data-lucide="log-out"></i><span>Log out</span></button>
        </div>
      </div>

    </div>
  </div>
</header>
