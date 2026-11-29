# EventsHub Event Creation Design

## Goal

Update the existing four-step event creation wizard to match the supplied workflow and rename the visible product brand from Event Planner to EventsHub. Keep all event, task, requirement, and team information frontend-only, persisted through the existing localStorage store.

## User flow

1. **Event Details:** retain the current event name, description, category, venue, date/time, attendee count, and total budget fields.
2. **Requirements:** show a curated catalog grouped by Food and Logistics, Equipment and Technical, Program and Media, Operations and Safety, and Custom Requirements. Users select any number of requirement cards; an “Others” action adds a custom requirement. Catalog cards carry a title, short description, icon, and category. Selecting a card creates one responsibility draft for that item. Users can remove selected items and edit each generated task later.
3. **Task Delegation:** render one task card per selected requirement. Each card supports multiple assignees, due date, allocated budget, priority (Low, Medium, High), status (Pending, In Progress, Completed), and optional instructions. Members come from the existing mock team. Show total event budget, allocated task budget, remaining budget, total responsibilities, assigned/unassigned counts, and unique assignees. Unassigned tasks are permitted and explicitly summarized. Task budget allocation cannot exceed the event budget.
4. **Review & Create:** summarize event details, selected requirements, task assignments, due dates, status, and budgets before saving.

## Data and persistence

- Continue using `EP.store` and its current localStorage key; do not introduce a backend, database, dependency, or new persistence layer.
- Requirement records keep their existing fields and gain stable catalog identifiers where needed. Task records gain `assigneeIds` (array), `budgetCents`, and `instructions`; existing `assigneeId` values are migrated/normalized in memory for display compatibility.
- Creation writes the event, selected requirements, and generated tasks together through `store.addEvent`. Each requirement/task references the created event ID. Existing mock and saved records remain readable.
- Each responsibility uses the existing task status values Pending, In Progress, Completed and priority values Low, Medium, High.
- Store task views that currently render one assignee should show all assigned members where practical; task filtering and counts must treat a task as assigned when its assignee list is nonempty.

## Interaction and visual behavior

- Preserve the existing modal, stepper, keyboard focus trap, Escape handling, unsaved draft confirmation, validation, and responsive treatment.
- Requirement cards are keyboard-operable buttons with selected state exposed through `aria-pressed`; selected count is visible.
- Keep currency arithmetic in integer cents. Show live allocated and remaining budget summaries while changing allocations and prevent continuing when allocations exceed budget.
- Continue to permit creating an event with zero requirements/tasks. Custom requirement names must be nonempty before they can create a task.
- Maintain light/dark themes and the existing restrained EventsHub design tokens. Match the screenshots’ dark modal hierarchy without forcing a dark-only theme.

## Branding scope

- Replace user-facing “Event Planner” product copy with “EventsHub” in the navbar, footer, About page, no-JavaScript message, metadata, and document titles.
- Keep internal identifiers and localStorage keys such as `ep.state.v1` unchanged for compatibility.

## Files likely to change

- `app/Views/components/event_wizard.php`
- `public/js/event-wizard.js`
- `public/js/event-store.js`
- `public/js/components/tasks.js`
- `public/js/pages/event-workspace.js` (only if required to display multi-member task data)
- `public/css/event-wizard.css`
- `public/css/responsive.css`
- `app/Controllers/Site.php`
- `app/Views/layouts/main.php`
- `app/Views/components/navbar.php`
- `app/Views/components/footer.php`
- `app/Views/pages/about.php`
- `app/Views/pages/index.php`
- focused JS/PHP tests for catalog selection, task persistence, budget validation, compatibility, and branding.

## Acceptance criteria

- Creating an event with selected catalog and custom requirements produces corresponding requirement and task records in localStorage.
- A task can have several assignees; assignment summary counts tasks and unique members correctly.
- Task budgets remain within the event budget and update summary values live.
- Review reflects the exact records that will be saved.
- Existing records that only have `assigneeId` still render correctly.
- Closing a modified wizard asks whether to discard, and keyboard access remains usable.
- All visible product branding says EventsHub.
- Existing pages and saved events remain usable in both themes and at narrow widths.

## Out of scope

- Server persistence, account-based officer directories, notifications, real budget payments, automatic task suggestions, and event editing through this wizard.
