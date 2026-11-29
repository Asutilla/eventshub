/* ==========================================================================
   About Us — editorial page with placeholders (no invented people).
   ========================================================================== */

(function (global) {
  'use strict';

  var EP = global.EP = global.EP || {};
  var ui = EP.ui;

  var PROBLEMS = [
    { icon: 'user-round-x', title: 'Delegating responsibilities', text: 'Responsibilities can be hard to distribute and track across student officers.' },
    { icon: 'calendar-x', title: 'Disorganized preparation', text: 'Event preparation and scheduling often live in scattered messages and notes.' },
    { icon: 'users', title: 'Managing participants', text: 'Coordinating participants and attendance is difficult without a shared view.' },
    { icon: 'chart-no-axes-column', title: 'Monitoring progress', text: 'It is rarely clear which tasks are done and what still needs attention.' }
  ];

  var AUDIENCE = [
    { icon: 'user-round-check', title: 'Student officers', text: 'Lead planning and delegate work with a clear shared checklist.' },
    { icon: 'building-2', title: 'School organizations', text: 'Keep every club event on one consistent, accessible workspace.' },
    { icon: 'calendar-check-2', title: 'Event organizers', text: 'Coordinate schedules, venues, requirements and budgets in one place.' },
    { icon: 'users-round', title: 'Student participants', text: 'See clear event details and know how to take part.' }
  ];

  var TEAM = [
    { initials: '??', role: 'Placeholder', text: 'Team member name to be supplied by the organization.' },
    { initials: '??', role: 'Placeholder', text: 'Team member name to be supplied by the organization.' },
    { initials: '??', role: 'Placeholder', text: 'Team member name to be supplied by the organization.' }
  ];

  function render() {
    return '' +
      '<section class="about-hero anim-item">' +
        '<span class="eyebrow">About us</span>' +
        '<h1>Making school event planning simpler.</h1>' +
        '<p>Event Planner is designed to help student officers and school organizations organize events, coordinate responsibilities, and manage activities through a centralized workspace.</p>' +
        '<button type="button" class="btn btn--primary" data-route="events" style="margin-top:14px;">' + ui.icon('arrow-right') + '<span>Explore Events</span></button>' +
      '</section>' +

      '<section class="section-block" aria-labelledby="whyTitle">' +
        '<div class="section-head-block anim-item"><div>' +
          '<span class="eyebrow">Why we created Event Planner</span>' +
          '<h2 class="section-heading" id="whyTitle">Planning should feel organized, not overwhelming.</h2>' +
        '</div></div>' +
        '<div class="problem-grid">' + PROBLEMS.map(function (p) {
          return '<article class="card problem-card card-interactive anim-item">' +
            '<span class="problem-card__icon">' + ui.icon(p.icon) + '</span>' +
            '<div><h3>' + ui.escapeHtml(p.title) + '</h3><p>' + ui.escapeHtml(p.text) + '</p></div>' +
          '</article>';
        }).join('') + '</div>' +
      '</section>' +

      '<section class="section-block" aria-labelledby="missionVisionTitle">' +
        '<div class="section-head-block anim-item"><div>' +
          '<span class="eyebrow">Our direction</span>' +
          '<h2 class="section-heading" id="missionVisionTitle">What guides this workspace.</h2>' +
        '</div></div>' +
        '<div class="mission-grid">' +
          '<article class="card mission-card anim-item"><div><span class="mission-card__kicker">Our mission</span>' +
            '<p>To simplify school event planning through organized workflows, better collaboration, and accessible planning tools.</p></div></article>' +
          '<article class="card mission-card anim-item"><div><span class="mission-card__kicker">Our vision</span>' +
            '<p>To help student organizations create successful events through efficient planning, clear responsibilities, and smarter coordination.</p></div></article>' +
        '</div>' +
      '</section>' +

      '<section class="section-block" aria-labelledby="audienceTitle">' +
        '<div class="section-head-block anim-item"><div>' +
          '<span class="eyebrow">Who we serve</span>' +
          '<h2 class="section-heading" id="audienceTitle">Built for everyone involved in an event.</h2>' +
        '</div></div>' +
        '<div class="audience-grid">' + AUDIENCE.map(function (a) {
          return '<article class="card audience-card card-interactive anim-item">' +
            '<span class="audience-card__icon">' + ui.icon(a.icon) + '</span>' +
            '<h3>' + ui.escapeHtml(a.title) + '</h3><p>' + ui.escapeHtml(a.text) + '</p>' +
          '</article>';
        }).join('') + '</div>' +
      '</section>' +

      '<section class="section-block" aria-labelledby="teamTitle">' +
        '<div class="section-head-block anim-item"><div>' +
          '<span class="eyebrow">Our team</span>' +
          '<h2 class="section-heading" id="teamTitle">The people behind the work.</h2>' +
          '<p class="section-lead">This section is intentionally left as editable placeholders — no names or photographs are assumed.</p>' +
        '</div></div>' +
        '<div class="team-grid">' + TEAM.map(function (m) {
          return '<article class="card team-card anim-item">' +
            '<span class="team-card__avatar">' + ui.escapeHtml(m.initials) + '</span>' +
            '<span class="team-card__role">' + ui.escapeHtml(m.role) + '</span>' +
            '<h3>Team member placeholder</h3><p>' + ui.escapeHtml(m.text) + '</p>' +
          '</article>';
        }).join('') + '</div>' +
      '</section>' +

      '<section class="closing-cta anim-item" aria-labelledby="aboutCtaTitle">' +
        '<span class="eyebrow">Next step</span>' +
        '<h2 id="aboutCtaTitle">See what is planned.</h2>' +
        '<p>Browse the demonstration schedule and open an event to explore its workspace.</p>' +
        '<button type="button" class="btn btn--primary" data-route="events">View Events ' + ui.icon('arrow-right') + '</button>' +
      '</section>';
  }

  function init() {}

  EP.pages = EP.pages || {};
  EP.pages.about = { render: render, init: init };
})(window);
