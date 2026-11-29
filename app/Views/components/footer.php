<footer class="app-footer">
  <div class="app-footer__inner">
    <div class="app-footer__brand">
      <span class="footer-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="6" width="26" height="23" rx="6" stroke="currentColor" stroke-width="1.8"/>
          <path d="M3 13h26M10 3v6M22 3v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          <rect x="9" y="17" width="5" height="5" rx="1.6" fill="currentColor"/>
        </svg>
      </span>
      <div>
        <strong class="app-footer__name">Event Planner</strong>
        <p class="app-footer__desc">A simple workspace for planning events, delegating responsibilities and keeping every schedule on track.</p>
      </div>
    </div>

    <nav class="app-footer__links" aria-label="Footer navigation">
      <a href="#home" data-route="home">Home</a>
      <a href="#events" data-route="events">Events</a>
      <a href="#calendar" data-route="calendar">Calendar</a>
      <a href="#about-us" data-route="about-us">About Us</a>
    </nav>
  </div>
  <div class="app-footer__bottom">
    <span>© <?= date('Y') ?> Event Planner. All rights reserved.</span>
    <span class="app-footer__note">Frontend demonstration · data stored locally in this browser</span>
  </div>
</footer>
