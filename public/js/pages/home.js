/* ==========================================================================
   Home — welcoming landing page (not a dashboard).
   Order: hero → what we do → schedule → closing CTA → footer (in layout).
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;

  var FEATURES = [
    { icon: 'calendar-check-2', title: 'Event Planning', text: 'Organize event details, schedules, venues, requirements, and budgets in one workspace.', tag: 'Frontend demo' },
    { icon: 'list-todo', title: 'Task Delegation', text: 'Assign responsibilities to organization members and monitor task completion.', tag: 'Saved locally' },
    { icon: 'users-round', title: 'Attendee Management', text: 'Help organizers coordinate participants and manage attendance.', tag: 'Demo data' },
    { icon: 'calendar-days', title: 'Smart Scheduling', text: 'Keep track of upcoming events, important activities, and deadlines.', tag: 'Saved locally' },
    { icon: 'sparkles', title: 'AI-Assisted Planning', text: 'Help organizers prepare event requirements and organize responsibilities through simulated AI assistance.', tag: 'Simulated', simulated: true },
    { icon: 'chart-no-axes-column', title: 'Event Reports', text: 'Review event progress, task completion, and planning summaries.', tag: 'Calculated locally' }
  ];

  function heroArt() {
    return '' +
      '<div class="hero-art" aria-hidden="true">' +
        '<div class="hero-art__halo"></div>' +
        '<div class="hero-art__board">' +
          '<div class="hero-board__head"><span>Preparation overview</span><span class="badge badge--success"><i class="status-dot status-dot--success"></i> On track</span></div>' +
          '<div class="hero-board__grid">' +
            ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d, i) {
              return '<span class="hero-board__cell' + (i === 2 || i === 5 ? ' is-event' : '') + (i === 4 ? ' is-today' : '') + '">' + d + '</span>';
            }).join('') +
          '</div>' +
          '<div class="hero-board__rows">' +
            '<div class="hero-board__row"><span class="hero-board__check is-done">' + ui.icon('check') + '</span><span class="hero-board__line"></span><span class="hero-board__line short"></span></div>' +
            '<div class="hero-board__row"><span class="hero-board__check is-done">' + ui.icon('check') + '</span><span class="hero-board__line"></span></div>' +
            '<div class="hero-board__row"><span class="hero-board__check">' + ui.icon('circle') + '</span><span class="hero-board__line short"></span><span class="hero-board__line"></span></div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-float hero-float--one">' + ui.icon('calendar-days') + '<span>Schedule ready</span></div>' +
        '<div class="hero-float hero-float--two">' + ui.icon('list-checks') + '<span>12 tasks assigned</span></div>' +
        '<div class="hero-float hero-float--three"><span class="hero-float__ring"></span><span>74% prepared</span></div>' +
      '</div>';
  }

  function render() {
    return '' +
      '<section class="hero anim-item" aria-labelledby="heroTitle">' +
        '<div class="hero__copy">' +
          '<span class="eyebrow">AI-powered event planning</span>' +
          '<h1 class="hero__title" id="heroTitle">Great events begin with a <em>better plan.</em></h1>' +
          '<p class="hero__lead">Plan school events, organize your team, delegate responsibilities, and manage schedules — all in one intelligent workspace.</p>' +
          '<div class="hero__actions">' +
            '<button type="button" class="btn btn--primary" data-route="events">' + ui.icon('arrow-right') + '<span>Explore Events</span></button>' +
            '<button type="button" class="btn btn--secondary" data-open-wizard>' + ui.icon('plus') + '<span>Create an Event</span></button>' +
          '</div>' +
          '<p class="hero__note">' + ui.icon('info') + '<span>Frontend demonstration · all data stays in this browser</span></p>' +
        '</div>' +
        heroArt() +
      '</section>' +

      '<section class="section-block" aria-labelledby="whatWeDoTitle">' +
        '<div class="section-head-block anim-item">' +
          '<div>' +
            '<span class="eyebrow">What we do</span>' +
            '<h2 class="section-heading" id="whatWeDoTitle">Everything you need to plan successful events.</h2>' +
          '</div>' +
          '<p class="section-lead">We help student leaders and school organizations simplify event planning, improve teamwork, and stay organized from preparation to completion.</p>' +
        '</div>' +
        '<div class="feature-grid">' + FEATURES.map(function (f) {
          return '' +
            '<article class="card feature-card card-interactive anim-item"' + (f.simulated ? ' data-simulated="true"' : '') + '>' +
              '<span class="feature-card__icon">' + ui.icon(f.icon) + '</span>' +
              '<h3>' + ui.escapeHtml(f.title) + '</h3>' +
              '<p>' + ui.escapeHtml(f.text) + '</p>' +
              '<span class="feature-card__tag">' + ui.escapeHtml(f.tag) + '</span>' +
            '</article>';
        }).join('') + '</div>' +
      '</section>' +

      (EP.components && EP.components.schedule ? EP.components.schedule.render() : '') +

      '<section class="closing-cta anim-item" aria-labelledby="ctaTitle">' +
        '<span class="eyebrow">Get started</span>' +
        '<h2 id="ctaTitle">Plan together. Achieve more.</h2>' +
        '<p>Bring your organization together and turn your next event into a successful experience.</p>' +
        '<button type="button" class="btn btn--primary" data-open-wizard>' + ui.icon('plus') + '<span>Start Planning</span></button>' +
      '</section>';
  }

  function init(root) {
    if (EP.components && EP.components.schedule) EP.components.schedule.init(root);
  }

  EP.pages = EP.pages || {};
  EP.pages.home = { render: render, init: init };
})(window);
