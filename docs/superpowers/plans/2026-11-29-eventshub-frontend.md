# EventsHub Frontend Implementation Plan

> **For agentic workers:** Use this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build the approved four-page EventsHub frontend in CodeIgniter 4, with Home, Events, Calendar, and About Us navigation and Tasks followed by Reports on Events.

**Architecture:** Use CI4 page-rendering routes/controllers and reusable PHP views for the shared shell. Organize custom CSS and vanilla JavaScript by shared concern and page; drive interactive content from a centralized localStorage-backed mock store. Keep all business records in the browser and all controllers limited to page rendering/navigation.

**Tech Stack:** CodeIgniter 4, PHP views, HTML5, custom CSS3, vanilla JavaScript ES6+, GSAP, GSAP Flip, SortableJS, Lucide icons, custom SVG, optional D3.js, Inter.

**Spec:** `docs/superpowers/specs/2026-11-29-eventshub-frontend-design.md`

## Global Constraints

- Use only the approved stack; do not introduce React, Vue, Angular, or Next.js.
- Do not add database connectivity, database schema work, models, authentication, authorization, backend APIs, external API integrations, real uploads, or server-side business logic.
- Do not modify database settings or install authentication packages.
- All event/task/report/staff data is mock data, centrally stored and persisted in localStorage where edits/preferences require persistence.
- Navigation order is Home, Events, Calendar, About Us.
- Events page order is event listings, Tasks, then Reports.
- Honor reduced motion, responsive layout, keyboard accessibility, light/dark themes, and the motion timings defined in the spec.

## Review Focus

- Empty, stale, or malformed localStorage must recover to valid defaults without breaking page rendering.
- Filtering and searching events/tasks with no matches must show a usable empty state and allow clearing filters.
- Resizing during the active-nav capsule animation must leave the capsule aligned with the current link.
- Reduced-motion preference must suppress nonessential transitions and chart animation.
- CSV export must correctly quote commas, quotes, and line breaks in mock report values.

## Environment and verification setup

- This checkout is not currently a Git repository, so there is no branch/worktree to use and commits are unavailable. Work remains inside the user-designated workspace.
- Laragon provides PHP 8.3 at `C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe` and Node 22 at `C:\laragon\bin\nodejs\node-v22\node.exe`; call these executables by full path because neither is on PATH.
- `vendor/` is absent. Restore the CodeIgniter project dependencies with `C:\laragon\bin\composer\composer.bat install` before PHP feature tests or application startup. Do not add database or authentication packages.
- Use Node's built-in test runner for pure frontend module tests; do not add an npm package manifest or test dependency solely for this work. Store browser modules and tests as `.mjs` to run natively without package-level module configuration.
- Real-browser and console verification depends on browser tooling being available; report it as unavailable if it is not.

---

### Task 1: Shared CI4 routes, shell, and visual foundation

**Files:**
- Modify: `app/Config/Routes.php`
- Modify: `app/Controllers/Home.php`
- Create: `app/Controllers/Site.php`
- Create: `app/Views/layouts/site.php`
- Create: `app/Views/components/navigation.php`
- Create: `app/Views/components/global-overlays.php`
- Create: `app/Views/pages/placeholder.php`
- Create: `public/assets/css/tokens.css`
- Create: `public/assets/css/global.css`
- Create: `public/assets/css/layout.css`
- Create: `public/assets/css/components.css`
- Create: `public/assets/css/animations.css`
- Create: `public/assets/js/app.js`
- Create: `public/assets/js/navigation.js`
- Create: `public/assets/js/theme.js`
- Create: `public/assets/js/transitions.js`
- Test: `tests/feature/SitePagesTest.php`

**Interfaces:**
- Produces GET routes `/`, `/events`, `/calendar`, `/about`, rendered by `Site::home`, `Site::events`, `Site::calendar`, `Site::about`.
- Produces layout inputs `title`, `activePage`, and `contentView`.
- Navigation links use the route names/paths above and `data-nav-link` for capsule measurement.

- [ ] Write feature tests for all four route status codes, page title markers, and active navigation state.
- [ ] Run `& 'C:\laragon\bin\composer\composer.bat' install` to restore the project's declared dependencies, then run `& 'C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe' vendor\bin\phpunit tests\feature\SitePagesTest.php`; confirm it fails because routes/views are missing.
- [ ] Implement the page-rendering routes/controller, shared layout, accessible navigation, placeholder page view, design tokens, responsive shell, theme toggle, active capsule, page transitions, and reduced-motion handling.
- [ ] Re-run the focused feature test and then `& 'C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe' vendor\bin\phpunit`; require all project tests to pass.

### Task 2: Central frontend store and global interaction primitives

**Files:**
- Create: `public/assets/js/store.js`
- Create: `public/assets/js/data/events.js`
- Create: `public/assets/js/data/tasks.js`
- Create: `public/assets/js/data/reports.js`
- Create: `public/assets/js/data/team.js`
- Create: `public/assets/js/toast.js`
- Create: `public/assets/js/command-palette.js`
- Create: `public/assets/js/creation-menu.js`
- Create: `public/assets/js/modal.js`
- Modify: `public/assets/js/app.js`
- Modify: `app/Views/components/global-overlays.php`
- Test: `tests/js/store.test.mjs`

**Interfaces:**
- `store.getState()`, `store.subscribe(listener)`, `store.update(updater, { undoable })`, and `store.undo()` provide shared state and reversible changes.
- Store state contains `events`, `tasks`, `reports`, `team`, `preferences`, and versioned persistence metadata.
- Page modules subscribe to the shared store and do not own duplicate datasets.

- [ ] Add tests for default state, persistence after reload simulation, malformed-storage recovery, subscriptions, and Undo.
- [ ] Run `& 'C:\laragon\bin\nodejs\node-v22\node.exe' --test tests/js/store.test.mjs`; confirm it fails because the store is absent.
- [ ] Implement the store and accessible toast, modal, command palette (Ctrl+K/Cmd+K), and `+ New` menu. Keep DOM-bound behavior in browser modules and test store behavior with Node's built-in runner.
- [ ] Run the focused Node tests and `& 'C:\laragon\bin\nodejs\node-v22\node.exe' --test tests/js/*.test.mjs`; verify keyboard open/close and localStorage behavior in browser when available.

### Task 3: Home page

**Files:**
- Create: `app/Views/pages/home.php`
- Create: `public/assets/css/pages/home.css`
- Create: `public/assets/js/pages/home.js`
- Modify: `app/Controllers/Site.php`
- Modify: `app/Views/layouts/site.php`

**Interfaces:**
- Home consumes `store.getState().events` and links event cards to `/events#event-{id}`.

- [ ] Add route/view assertions for the welcome hero, “What we do,” and upcoming events landmarks.
- [ ] Run the focused feature test and confirm it fails on the missing Home content.
- [ ] Implement a welcoming hero with a clear events call-to-action, concise services section, curated upcoming event cards, responsive layouts, and staggered motion using the shared store.
- [ ] Run focused and full tests; verify Home at narrow and wide viewports when browser tooling is available.

### Task 4: Events discovery and event interactions

**Files:**
- Create: `app/Views/pages/events.php`
- Create: `public/assets/css/pages/events.css`
- Create: `public/assets/js/pages/events.js`
- Create: `public/assets/js/components/event-card.js`
- Create: `public/assets/js/components/event-editor.js`
- Modify: `app/Controllers/Site.php`
- Modify: `app/Views/layouts/site.php`
- Test: `tests/js/events.test.mjs`

**Interfaces:**
- Event records use stable `id`, `title`, `description`, `category`, `startAt`, `endAt`, `venue`, `status`, and `teamIds` properties.
- `events.js` filters/sorts shared event records and renders event cards/details.

- [ ] Add tests for event search, category/status filters, date sorting, create/edit persistence, and empty results.
- [ ] Run focused tests and confirm missing event behavior fails.
- [ ] Implement Events discovery, filters, details drawer/modal, creation/editing with mock data, and responsive event schedule presentation.
- [ ] Run focused and full tests; verify changes appear on Home and Calendar through the shared store.

### Task 5: Tasks board and list

**Files:**
- Create: `public/assets/js/pages/tasks.js`
- Create: `public/assets/js/components/task-board.js`
- Create: `public/assets/js/components/task-editor.js`
- Create: `public/assets/css/components/task-board.css`
- Modify: `app/Views/pages/events.php`
- Modify: `public/assets/js/store.js`
- Test: `tests/js/tasks.test.mjs`

**Interfaces:**
- Task records use `id`, `title`, `description`, `status`, `priority`, `dueAt`, `assigneeId`, and `eventId`.
- Statuses are `backlog`, `in_progress`, `review`, and `done`.
- Task component renders into the Events page’s `#tasks` section before Reports.

- [ ] Add tests for drag/status change, search/filter, board/list switching, dynamic counts, create/edit, and Undo.
- [ ] Run focused tests and confirm task interactions fail before implementation.
- [ ] Implement accessible four-column SortableJS board, list view, filters, task editor, shared-store updates, and reduced-motion behavior.
- [ ] Run focused and full tests; verify the Tasks section precedes Reports in document order.

### Task 6: Reports below Tasks

**Files:**
- Create: `public/assets/js/pages/reports.js`
- Create: `public/assets/js/components/report-charts.js`
- Create: `public/assets/css/components/reports.css`
- Modify: `app/Views/pages/events.php`
- Test: `tests/js/reports.test.mjs`

**Interfaces:**
- Reports consume `store.getState().reports` and expose metric/timeframe controls and CSV export.
- Reports render into `#reports`, immediately after `#tasks` in the Events page.

- [ ] Add tests for metric/timeframe selection, chart data mapping, CSV quoting, and download filename.
- [ ] Run focused tests and confirm the missing report behavior fails.
- [ ] Implement animated KPI counters, responsive SVG spline and bar charts, hover crosshair/tooltips, fee-burn table, metric/timeframe switching, and client-side CSV export.
- [ ] Run focused and full tests; check chart accessibility and reduced-motion rendering.

### Task 7: Calendar views and editing

**Files:**
- Create: `app/Views/pages/calendar.php`
- Create: `public/assets/css/pages/calendar.css`
- Create: `public/assets/js/pages/calendar.js`
- Create: `public/assets/js/components/calendar-grid.js`
- Modify: `app/Controllers/Site.php`
- Test: `tests/js/calendar.test.mjs`

**Interfaces:**
- Calendar consumes the shared event store and event editor interface from Task 4.
- View modes are `month`, `week`, and `day`; selected date and filters are UI state.

- [ ] Add tests for date navigation, view switching, event placement, category filters, and event edit propagation.
- [ ] Run focused tests and confirm calendar interactions fail before implementation.
- [ ] Implement month/week/day layouts, navigation, date selection, discipline/category filters, event detail/edit flow, and team availability cards.
- [ ] Run focused and full tests; verify calendar layout at mobile and desktop widths.

### Task 8: About Us and team profiles

**Files:**
- Create: `app/Views/pages/about.php`
- Create: `public/assets/css/pages/about.css`
- Create: `public/assets/js/pages/about.js`
- Modify: `app/Controllers/Site.php`
- Test: `tests/feature/SitePagesTest.php`

**Interfaces:**
- About consumes `store.getState().team` for team profiles, availability, capacity, and event assignments.

- [ ] Add assertions for organization story, services, staff directory, and event call-to-action landmarks.
- [ ] Run focused tests and confirm the content assertions fail before implementation.
- [ ] Implement editorial About Us content and accessible staff profile cards with availability/capacity indicators and assignments derived from shared mock data.
- [ ] Run focused and full tests; verify profile layouts responsively.

### Task 9: Cross-page integration, accessibility, and quality assurance

**Files:**
- Modify: `public/assets/js/app.js`
- Modify: `public/assets/js/store.js`
- Modify: shared CSS and page JS as required by findings
- Test: `tests/feature/SitePagesTest.php`
- Test: `tests/js/*.test.mjs`

**Interfaces:**
- All route pages share theme, navigation, global search/create, toast, modal, and store behavior.
- Any event/task change is reflected in every dependent section without reload.

- [ ] Add integration assertions for route navigation markers, cross-page event/task state, and persistent theme.
- [ ] Run all available tests and confirm any missing integration behavior fails before fixing it.
- [ ] Complete responsive, keyboard, focus management, unsaved-change, Undo, reduced-motion, and localStorage fallback checks; fix findings.
- [ ] Run `& 'C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe' vendor\bin\phpunit`, `& 'C:\laragon\bin\nodejs\node-v22\node.exe' --test tests/js/*.test.mjs`, and PHP syntax checks for changed PHP files. Start the application and test in a real browser if tooling is available; inspect console errors and report unavailable browser verification accurately.
