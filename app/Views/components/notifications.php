<div class="notifications" id="notifications" data-url="<?= esc(parse_url(site_url('notifications'), PHP_URL_PATH), 'attr') ?>">
  <button type="button" class="icon-btn notifications__bell" id="notificationBell"
          aria-label="Notifications" aria-expanded="false" aria-controls="notificationPanel">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M10 20a2 2 0 0 0 4 0M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9"/>
    </svg>
    <span class="notifications__count" id="notificationCount" aria-hidden="true" hidden></span>
  </button>
  <section class="notifications__panel" id="notificationPanel" aria-labelledby="notificationTitle" hidden>
    <div class="notifications__header">
      <h2 id="notificationTitle">Notifications</h2>
      <button type="button" class="btn btn--ghost btn--sm" id="notificationsReadAll" aria-disabled="true">Mark all as read</button>
    </div>
    <div class="notifications__body">
      <p class="notifications__status muted" id="notificationStatus" role="status" hidden></p>
      <ul class="notifications__list" id="notificationList"></ul>
      <button type="button" class="btn btn--ghost btn--sm notifications__older" id="notificationsOlder" hidden>Load older notifications</button>
    </div>
  </section>
</div>
