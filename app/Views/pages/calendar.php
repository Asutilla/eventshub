<?php
/** Calendar page. Controls are static; the grid and date panel come from JS. */
?>
<div class="page-header anim-item">
  <div>
    <span class="eyebrow">Calendar</span>
    <h1 class="page-title">Calendar</h1>
    <p class="page-subtitle">Browse events by date and open an event workspace directly from the calendar.</p>
  </div>
  <div class="page-header__actions">
    <button type="button" class="btn btn--primary" data-open-wizard><i data-lucide="plus" aria-hidden="true"></i><span>New Event</span></button>
  </div>
</div>

<div class="calendar-toolbar anim-item">
  <div class="calendar-title">
    <h2 id="calendarMonth">Calendar</h2>
    <span class="meta-text">Shared event schedule</span>
  </div>
  <div class="calendar-controls">
    <button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="prev" aria-label="Previous month"><i data-lucide="chevron-left" aria-hidden="true"></i></button>
    <button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="today">Today</button>
    <button type="button" class="btn btn--secondary btn--sm" data-calendar-nav="next" aria-label="Next month"><i data-lucide="chevron-right" aria-hidden="true"></i></button>
    <select class="select-field" id="calendarView" aria-label="Calendar view">
      <option value="month">Month view</option>
      <option value="week">Week view</option>
    </select>
  </div>
</div>

<div id="calendarBody"></div>
<div id="calendarSelected"></div>
