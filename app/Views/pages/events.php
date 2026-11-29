<?php
/** Events page. Static controls; the grid is hydrated from the shared store. */
?>
<div class="page-header anim-item">
  <div>
    <span class="eyebrow">Events</span>
    <h1 class="page-title">Events</h1>
    <p class="page-subtitle">Browse your events and open a workspace for planning, tasks and reports.</p>
  </div>
  <div class="page-header__actions">
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<div class="toolbar anim-item">
  <div class="search-field">
    <i data-lucide="search" aria-hidden="true"></i>
    <input type="search" id="eventsSearch" placeholder="Search events or venues…" aria-label="Search events">
  </div>
  <select class="select-field" id="eventsStatus" aria-label="Filter by status"><option value="all">All statuses</option></select>
  <select class="select-field" id="eventsCategory" aria-label="Filter by category"><option value="all">All categories</option></select>
  <select class="select-field" id="eventsSort" aria-label="Sort events">
    <option value="date">Sort: Date</option>
    <option value="title">Sort: Title</option>
    <option value="progress">Sort: Progress</option>
    <option value="budget">Sort: Budget</option>
  </select>
</div>

<div id="eventsGrid"></div>
