<header class="topbar" id="topbar">
  <div class="topbar__inner">

    <a class="brand" href="<?= esc(parse_url(site_url(), PHP_URL_PATH) ?: '/', 'attr') ?>" data-nav-brand aria-label="EventsHub — go to Home">
      <span class="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="6" width="26" height="23" rx="6" stroke="currentColor" stroke-width="1.8"/>
          <path d="M3 13h26M10 3v6M22 3v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          <rect x="9" y="17" width="5" height="5" rx="1.6" fill="currentColor"/>
          <rect x="18" y="17" width="5" height="5" rx="1.6" fill="currentColor" opacity=".45"/>
        </svg>
      </span>
      <span class="brand__text">
        <span class="brand__name">EventsHub</span>
        <span class="brand__subtitle">Event planning workspace</span>
      </span>
    </a>

    <nav class="nav-pill-wrap" aria-label="Main navigation">
      <div class="nav-pill" id="navPillBar" role="tablist" aria-label="Website sections">
        <span class="nav-pill__indicator" id="navPillIndicator" aria-hidden="true"></span>
        <?php foreach (['home' => 'Home', 'events' => 'Events', 'calendar' => 'Calendar', 'about-us' => 'About Us'] as $route => $label): ?>
          <a href="<?= esc(parse_url(site_url($route), PHP_URL_PATH), 'attr') ?>" class="nav-link<?= $activePage === $route ? ' is-active' : '' ?>" data-route="<?= $route ?>" role="tab" aria-selected="<?= $activePage === $route ? 'true' : 'false' ?>"><?= $label ?></a>
        <?php endforeach; ?>
      </div>
    </nav>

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

      <div class="account-menu-wrap" id="accountMenuWrap">
        <button type="button" class="avatar-btn" id="avatarBtn" aria-label="Open account" title="Account" aria-haspopup="menu" aria-expanded="false" aria-controls="accountMenu">EH</button>
        <div class="account-menu" id="accountMenu" role="menu" aria-label="Account menu" hidden>
          <button type="button" role="menuitem" data-account-menu-action="profile"><i data-lucide="user-round"></i><span>My Profile</span></button>
          <button type="button" role="menuitem" data-account-menu-action="logout"><i data-lucide="log-out"></i><span>Log out</span></button>
        </div>
      </div>

    </div>
  </div>
</header>
