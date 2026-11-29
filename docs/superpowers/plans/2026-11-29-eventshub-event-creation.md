# EventsHub Event Creation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Upgrade the existing event wizard to provide catalog-based requirements, generated editable tasks with multi-member assignment and budgets, and EventsHub branding.

**Architecture:** Keep the CodeIgniter shell and browser-only app architecture. Extend the centralized localStorage store for compatible multi-assignee tasks and let the wizard build an in-memory draft, validate it, then persist event, requirements, and tasks together through `EP.store.addEvent`.

**Tech Stack:** CodeIgniter 4 views/controllers, vanilla JavaScript, custom CSS, localStorage, existing test tooling.

**Spec:** `docs/superpowers/specs/2026-11-29-event-creation-design.md`

## Global Constraints

- Do not add backend persistence, database work, dependencies, or API integrations.
- Keep the existing localStorage key and accept current records using `assigneeId`.
- Use integer cents for currency calculations.
- Preserve keyboard operation, focus trapping, discard confirmation, themes, and responsive behavior.
- Replace all visible product copy “Event Planner” with “EventsHub”.

## Review Focus

- Saved legacy task with only `assigneeId` remains assigned and readable after reload.
- No selected requirements and unassigned responsibilities remain valid wizard states.
- Custom requirement names are validated before task creation.
- Task allocation exactly at budget passes; allocation above budget blocks progress.
- Two tasks assigned to the same member count as two assigned tasks and one unique member.

---

### Task 1: Store compatibility and task assignment model

**Files:**
- Modify: `public/js/event-store.js`
- Modify: task display/filter code in `public/js/components/tasks.js` and `public/js/pages/event-workspace.js` as necessary
- Create or modify: `tests/js/event-store.test.mjs` (use existing Node test conventions if present)

**Interfaces:**
- `store.addEvent(event, tasks, requirements)` remains the atomic creation entry point.
- New tasks use `assigneeIds: string[]`, `budgetCents: number`, and `instructions: string`.
- Store helper normalizes `assigneeIds` from legacy `assigneeId` without changing existing stored data format unnecessarily.

- [ ] Write tests proving new multi-assignee fields persist, legacy single assignees normalize, and assigned-task/unique-member counts are distinct.
- [ ] Run the focused test and confirm it fails on the current store.
- [ ] Implement backward-compatible task normalization and any shared assignment helpers.
- [ ] Update task list/workspace rendering to display all assignees and count a task assigned when it has at least one member.
- [ ] Run the focused test and existing JS tests.

### Task 2: Requirement catalog and task delegation wizard

**Files:**
- Modify: `app/Views/components/event_wizard.php`
- Modify: `public/js/event-wizard.js`
- Modify: `public/css/event-wizard.css`
- Modify: `public/css/responsive.css`
- Create or modify: `tests/js/event-wizard.test.mjs` where the current harness permits pure logic tests

**Interfaces:**
- Wizard catalog entries have `id`, `group`, `name`, `description`, `icon`, and `task defaults`.
- Draft requirements have catalog identity and cost/deadline fields; each selected requirement has one linked task draft.
- Task draft fields: `title`, `description`, `assigneeIds`, `deadline`, `budgetText`, `priority`, `status`, `instructions`.

- [ ] Add tests for catalog selection producing exactly one task, deselection removing its task, custom names, multi-assignee normalization, and budget boundary validation.
- [ ] Run focused tests and confirm failures before implementation.
- [ ] Replace free-form requirement-only rows with grouped selectable requirement cards and an add-custom interaction.
- [ ] Build task delegation cards with member selection, due date, allocated budget, priority, status, and instructions.
- [ ] Add live budget and assignment summaries; reject allocation greater than total event budget.
- [ ] Update review screen to show selections and all task values that will be saved.
- [ ] Persist `assigneeIds`, `budgetCents`, and instructions through the existing `addEvent` call while keeping requirement/task references.
- [ ] Run focused and full JS tests; inspect PHP-rendered markup for valid IDs and accessible labels.

### Task 3: EventsHub visible branding

**Files:**
- Modify: `app/Controllers/Site.php`
- Modify: `app/Views/layouts/main.php`
- Modify: `app/Views/components/navbar.php`
- Modify: `app/Views/components/footer.php`
- Modify: `app/Views/pages/about.php`
- Modify: `app/Views/pages/index.php`
- Create or modify: `tests/feature/BrandingTest.php` if the existing CI4 test harness supports feature tests

**Interfaces:**
- All page titles, brand labels, metadata, and no-JavaScript copy use EventsHub.
- Internal EP symbols, data keys, and localStorage key remain unchanged.

- [ ] Add a check/test asserting no user-facing “Event Planner” copy remains in the listed views and page titles contain EventsHub.
- [ ] Apply the visible copy updates without changing internal persistence identifiers.
- [ ] Run the branding check and PHP syntax checks on modified PHP files.

### Task 4: End-to-end verification and responsive refinement

**Files:**
- Modify only issues found in Tasks 1–3.

- [ ] Run the complete available JS test suite.
- [ ] Run the complete available PHP test suite and PHP lint for modified views/controllers.
- [ ] Verify brand strings with `rg -n -i "Event Planner" app public`.
- [ ] Inspect wizard CSS at desktop and narrow viewport breakpoints; confirm dialog body scrolls while header/footer remain reachable.
- [ ] Manually verify wizard flow when browser tooling is available: catalog selection, custom requirement, multiple assignees, budget validation, review, save, refresh persistence, and legacy task display.
- [ ] Report any verification unavailable in the environment.
