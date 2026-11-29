<?php
/**
 * Home page. Static content lives here; the schedule is hydrated by JS.
 */
$features = [
    ['icon' => 'calendar-check-2', 'title' => 'Event Planning', 'text' => 'Organize event details, schedules, venues, requirements, and budgets in one workspace.', 'tag' => 'Frontend demo', 'simulated' => false],
    ['icon' => 'list-todo', 'title' => 'Task Delegation', 'text' => 'Assign responsibilities to organization members and monitor task completion.', 'tag' => 'Saved locally', 'simulated' => false],
    ['icon' => 'users-round', 'title' => 'Attendee Management', 'text' => 'Help organizers coordinate participants and manage attendance.', 'tag' => 'Demo data', 'simulated' => false],
    ['icon' => 'calendar-days', 'title' => 'Smart Scheduling', 'text' => 'Keep track of upcoming events, important activities, and deadlines.', 'tag' => 'Saved locally', 'simulated' => false],
    ['icon' => 'sparkles', 'title' => 'AI-Assisted Planning', 'text' => 'Help organizers prepare event requirements and organize responsibilities through simulated AI assistance.', 'tag' => 'Simulated', 'simulated' => true],
    ['icon' => 'chart-no-axes-column', 'title' => 'Event Reports', 'text' => 'Review event progress, task completion, and planning summaries.', 'tag' => 'Calculated locally', 'simulated' => false],
];
$days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
?>
<section class="hero anim-item" aria-labelledby="heroTitle">
  <div class="hero__copy">
    <span class="eyebrow">AI-powered event planning</span>
    <h1 class="hero__title" id="heroTitle">Great events begin with a <em>better plan.</em></h1>
    <p class="hero__lead">Plan school events, organize your team, delegate responsibilities, and manage schedules — all in one intelligent workspace.</p>
    <div class="hero__actions">
      <button type="button" class="btn btn--primary" data-route="events"><i data-lucide="arrow-right" aria-hidden="true"></i><span>Explore Events</span></button>
      <button type="button" class="btn btn--secondary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>Create an Event</span></button>
    </div>
    <p class="hero__note"><i data-lucide="info" aria-hidden="true"></i><span>Frontend demonstration · all data stays in this browser</span></p>
  </div>

  <div class="hero-art" aria-hidden="true">
    <div class="hero-art__halo"></div>
    <div class="hero-art__board">
      <div class="hero-board__head">
        <span>Preparation overview</span>
        <span class="badge badge--success"><i class="status-dot status-dot--success"></i> On track</span>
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
    <div class="hero-float hero-float--one"><i data-lucide="calendar-days" aria-hidden="true"></i><span>Schedule ready</span></div>
    <div class="hero-float hero-float--two"><i data-lucide="list-checks" aria-hidden="true"></i><span>12 tasks assigned</span></div>
    <div class="hero-float hero-float--three"><span class="hero-float__ring"></span><span>74% prepared</span></div>
  </div>
</section>

<section class="section-block" aria-labelledby="whatWeDoTitle">
  <div class="section-head-block anim-item">
    <div>
      <span class="eyebrow">What we do</span>
      <h2 class="section-heading" id="whatWeDoTitle">Everything you need to plan successful events.</h2>
    </div>
    <p class="section-lead">We help student leaders and school organizations simplify event planning, improve teamwork, and stay organized from preparation to completion.</p>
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

<div id="scheduleMount"></div>

<section class="closing-cta anim-item" aria-labelledby="ctaTitle">
  <span class="eyebrow">Get started</span>
  <h2 id="ctaTitle">Plan together. Achieve more.</h2>
  <p>Bring your organization together and turn your next event into a successful experience.</p>
  <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>Start Planning</span></button>
</section>
