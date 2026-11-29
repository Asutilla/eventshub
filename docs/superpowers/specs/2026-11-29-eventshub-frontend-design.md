a# EventsHub Frontend Design

## Goal

Build a polished, responsive CodeIgniter 4 frontend for an events organization, with a welcoming public Home page and four persistent navigation destinations: Home, Events, Calendar, and About Us. The Events page combines event discovery and management with a Tasks board followed immediately by Reports.

## Product structure

### Global navigation

- Persistent horizontal navigation links to Home, Events, Calendar, and About Us.
- An animated active navigation capsule indicates the current route.
- Shared page transitions, responsive behavior, theme control, and a global creation menu are provided by the shared shell.
- The shell is rendered by CodeIgniter views. Controllers only render pages and handle frontend navigation.

### Home

- Open with a welcoming, visitor-facing hero that introduces the organization and gives a clear path to explore events.
- Follow the hero with a concise “What we do” section.
- Show a curated upcoming-events section with date, name, venue or format, and a route to event details.
- Provide a clear link to the full Events page.

### Events

- Provide searchable, filterable event listings with date, category, venue/format, and status.
- Support event details and frontend-only event creation/editing using mock data.
- Place a Tasks section below the event listings. Tasks support board and list views, search/filter, create/edit, drag-and-drop status changes, and dynamic counts.
- Place Reports directly below Tasks in the page flow. Reports provide timeframe and metric selection, SVG charts, tooltips, a fee-burn summary, and client-side CSV export.
- Preserve the supplied sequence: Tasks first, Reports immediately after.

### Calendar

- Provide month, week, and day views with date navigation and event details.
- Allow frontend-only event creation/editing with shared mock data.
- Include date selection, category filters, and team availability context where relevant to an event.

### About Us

- Explain the organization’s purpose and services in an approachable, editorial layout.
- Include team/staff profiles and capacity/availability information in this page, since there is no separate Team navigation destination.
- Include a clear path back to upcoming events.

## Visual and motion direction

- Create a premium, editorial events-hub visual identity rather than a generic admin dashboard.
- Use Inter typography, custom CSS, clear typographic hierarchy, generous spacing, rounded surfaces, and a restrained palette with light and dark modes.
- Use the supplied Talmo — Lubbio & Moor reference direction as the visual target when its reference material is available; exact colors, spacing, radii, and easing should follow that specification/reference rather than being invented independently.
- Motion should clarify navigation and feedback: page exit 150ms, entrance 500ms, card stagger 45ms, nav capsule 350ms, drawer entrance 350ms/exit 280ms, toast entrance 300ms, number count-up 700ms, chart reveal 650–750ms, bar stagger 25ms, theme transition 300ms, and button hover 150–200ms.
- Respect `prefers-reduced-motion`; avoid duplicate animations, flicker, and layout shifts.

## Shared interactions and state

- Use organized JavaScript modules and one centralized mock-data store shared by all pages.
- Persist prototype preferences and editable event/task state in localStorage so refreshes preserve interactions.
- Implement global search with Ctrl+K/Cmd+K, a global “+ New” menu, accessible modals/drawers, a bottom-center toast, Undo for reversible edits, theme persistence, keyboard access, and unsaved-change confirmation.
- All visible controls must work in the frontend or be clearly identified as future backend-dependent.
- Cross-page statistics and event/task references must derive from the shared store rather than duplicated hardcoded datasets.

## Technology and boundaries

- Use CodeIgniter 4 for routes, page-rendering controllers, layouts, and reusable PHP views.
- Use HTML5, custom CSS3, vanilla JavaScript ES6+, GSAP, GSAP Flip, SortableJS, Lucide icons, custom SVG, and D3.js only if needed; use Inter font.
- Do not use React, Vue, Angular, or Next.js.
- Do not implement database connections, migrations, seeders, models, authentication, authorization, backend APIs, server-side business logic, external API integrations, or real file uploads.
- Do not modify database settings or install authentication packages.
- Do not add package dependencies unless they are within the specified stack and needed; prefer the project’s existing asset approach.
- Treat all event, task, report, and staff information as realistic frontend mock data.

## Quality requirements

- Verify all four CodeIgniter routes and their shared layout.
- Check the interactive flows, localStorage persistence, keyboard navigation, light/dark themes, reduced-motion behavior, and responsive layout.
- Run the app and inspect browser console/runtime errors when browser tooling is available. Clearly report any verification unavailable in the environment.
- Keep the work divided into independently reviewable implementation phases: shared shell and design system; Home; Events and task board; Reports; Calendar; About Us/team; then global interaction integration and responsive/accessibility refinement.

## Assumptions

- The current repository contains only the stock CodeIgniter welcome page and has no event-specific copy, images, or previously shared reference image available locally.
- Where the named visual reference cannot be inspected, use a restrained premium editorial direction and keep tokens centralized so visual calibration is straightforward.
- “Reports below Tasks” means Reports follows the Tasks section in the Events page’s vertical content order.
