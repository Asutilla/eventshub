<?php
$features = [
    ['icon' => 'calendar-check-2', 'title' => 'Event Planning', 'text' => 'Organize event details, schedules, venues, requirements, and budgets in one workspace.', 'tag' => 'Workspace', 'simulated' => false],
    ['icon' => 'list-todo', 'title' => 'Task Delegation', 'text' => 'Assign responsibilities to organization members and monitor task completion.', 'tag' => 'Team tasks', 'simulated' => false],
    ['icon' => 'users-round', 'title' => 'Attendee Management', 'text' => 'Help organizers coordinate participants and manage attendance.', 'tag' => 'Event roster', 'simulated' => false],
    ['icon' => 'calendar-days', 'title' => 'Smart Scheduling', 'text' => 'Keep track of upcoming events, important activities, and deadlines.', 'tag' => 'Event calendar', 'simulated' => false],
    ['icon' => 'chart-no-axes-column', 'title' => 'Event Reports', 'text' => 'Review event progress, task completion, and planning summaries.', 'tag' => 'Calculated locally', 'simulated' => false],
];
$days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
?>
<section class="hero anim-item" aria-labelledby="heroTitle">
  <div class="hero__copy">
    <span class="eyebrow">Campus events for students</span>
    <h1 class="hero__title" id="heroTitle">Find your next <em>campus event.</em></h1>
    <p class="hero__lead">Discover upcoming workshops, competitions, and student activities, then register to attend. Planning an event of your own? You can organize it here, too.</p>
    <div class="hero__actions">
      <a class="btn btn--primary" href="#upcoming-events"><i data-lucide="arrow-down" aria-hidden="true"></i><span>Browse events</span></a>
    </div>
    <p class="hero__note"><i data-lucide="info" aria-hidden="true"></i><span>Anyone can browse. Sign in to register.</span></p>
  </div>

  <div class="hero-art" aria-hidden="true">
    <div class="hero-art__halo"></div>
    <div class="hero-art__board">
      <div class="hero-board__head">
        <span>Campus calendar</span>
        <span class="badge badge--success">Student life</span>
      </div>
      <div class="hero-board__grid">
        <?php foreach ($days as $i => $day) : ?>
          <span class="hero-board__cell<?= in_array($i, [2, 5], true) ? ' is-event' : '' ?><?= $i === 4 ? ' is-today' : '' ?>"><?= esc($day) ?></span>
        <?php endforeach; ?>
      </div>
      <div class="hero-board__rows">
        <div class="hero-board__row"><span class="hero-board__check is-done"><i data-lucide="check" aria-hidden="true"></i></span><span class="hero-board__line"></span><span class="hero-board__line short"></span></div>
        <div class="hero-board__row"><span class="hero-board__check is-done"><i data-lucide="check" aria-hidden="true"></i></span><span class="hero-board__line"></span></div>
        <div class="hero-board__row"><span class="hero-board__check"><i data-lucide="circle" aria-hidden="true"></i></span><span class="hero-board__line short"></span><span class="hero-board__line"></span></div>
      </div>
    </div>
    <div class="hero-float hero-float--one"><i data-lucide="calendar-days" aria-hidden="true"></i><span>Find campus events</span></div>
    <div class="hero-float hero-float--two"><i data-lucide="map-pin" aria-hidden="true"></i><span>See where it’s happening</span></div>
    <div class="hero-float hero-float--three"><i data-lucide="ticket" aria-hidden="true"></i><span>Register to attend</span></div>
  </div>
</section>

<section class="section-block home-events" id="upcoming-events" aria-labelledby="upcomingEventsTitle">
  <div class="section-head-block">
    <div>
      <span class="eyebrow">For students</span>
      <h2 class="section-heading" id="upcomingEventsTitle">Campus events</h2>
      <p class="section-lead">See what’s happening on campus and register for events you’d like to attend.</p>
    </div>
    <a class="btn btn--secondary" href="<?= esc($urls['events'], 'attr') ?>">Browse all events <i data-lucide="arrow-right" aria-hidden="true"></i></a>
  </div>
  <?php if ($studentEvents === []): ?>
    <div class="empty-state">
      <i data-lucide="calendar" aria-hidden="true"></i>
      <strong>No upcoming or ongoing public events</strong>
      <p>Check back for new workshops, competitions, and campus activities.</p>
    </div>
  <?php else: ?>
    <div class="events-grid">
      <?php foreach ($studentEvents as $event): ?>
        <?php
        $id = $event['id'];
        $detailsUrl = parse_url(site_url("events/{$id}/info"), PHP_URL_PATH);
        $starts = new DateTimeImmutable($event['date'] . ' ' . $event['startTime']);
        $registered = ! empty($event['registered']);
        ?>
        <article class="card event-card">
          <div class="event-card__top">
            <div>
              <span class="badge"><?= esc($event['category'] ?: 'Other') ?></span>
              <h3 class="event-card__title"><?= esc($event['title']) ?></h3>
            </div>
            <?php if ($event['inProgress']): ?>
              <span class="badge badge--warning">In progress</span>
            <?php elseif ($registered): ?>
              <span class="badge badge--success">You’re registered</span>
            <?php elseif ($event['registrationOpen']): ?>
              <span class="badge badge--success">Registration open</span>
            <?php else: ?>
              <span class="badge">Registration closed</span>
            <?php endif; ?>
          </div>
          <?php if ($event['description'] !== ''): ?>
            <p class="event-card__desc"><?= esc($event['description']) ?></p>
          <?php endif; ?>
          <div class="event-card__meta">
            <span class="event-card__meta-item"><i data-lucide="calendar" aria-hidden="true"></i><time datetime="<?= esc($starts->format('Y-m-d\TH:i'), 'attr') ?>"><?= esc($starts->format('M d · g:i A')) ?></time></span>
            <span class="event-card__meta-item"><i data-lucide="map-pin" aria-hidden="true"></i><?= esc($event['venue'] ?: 'Venue TBA') ?></span>
          </div>
          <div class="event-card__foot">
            <?php if ($registered && $event['inProgress']): ?><span class="badge badge--success">You’re registered</span><?php endif; ?>
            <a class="btn btn--secondary" href="<?= esc($detailsUrl, 'attr') ?>">Event details</a>
            <?php if ($event['registrationOpen'] && ! $registered && ! in_array($id, $teamEventIds, true)): ?>
              <?= view('components/event_registration', ['event' => $event, 'currentUser' => $currentUser], ['saveData' => false]) ?>
            <?php endif; ?>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</section>

<?= view('components/event_schedule', ['upcoming' => $upcoming, 'selected' => $selected]) ?>

<section class="section-block" id="for-organizers" aria-labelledby="whatWeDoTitle">
  <div class="section-head-block anim-item">
    <div>
      <span class="eyebrow">For organizers</span>
      <h2 class="section-heading" id="whatWeDoTitle">Everything you need to plan successful events.</h2>
      <p class="section-lead">We help student leaders and school organizations simplify event planning, improve teamwork, and stay organized from preparation to completion.</p>
    </div>
  </div>
  <div class="feature-grid">
    <?php foreach ($features as $feature) : ?>
      <article class="card feature-card card-interactive anim-item"<?= $feature['simulated'] ? ' data-simulated="true"' : '' ?>>
        <span class="feature-card__icon"><i data-lucide="<?= esc($feature['icon'], 'attr') ?>" aria-hidden="true"></i></span>
        <h3><?= esc($feature['title']) ?></h3>
        <p><?= esc($feature['text']) ?></p>
        <span class="feature-card__tag"><?= esc($feature['tag']) ?></span>
      </article>
    <?php endforeach; ?>
  </div>
</section>

<section class="closing-cta anim-item" aria-labelledby="ctaTitle">
  <span class="eyebrow">Get started</span>
  <h2 id="ctaTitle">Plan together. Achieve more.</h2>
  <p>Bring your organization together and turn your next event into a successful experience.</p>
  <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>Create an event</span></button>
</section>
