# Implementation progress

| Phase | Status | Notes |
|---|---|---|
| 1. Foundation | Source complete, not built | Maven and npm config, Flyway V1, entities, repositories |
| 2. Authentication | Source complete, not built | JWT cookies, CSRF, refresh rotation, rate limiting |
| 3. Layout | Source complete, not built | Sidebar, top bar, mobile drawer, theme tokens |
| 4. Core CRM | Source complete, not built | Leads (incl. conversion, import/export), customers, companies, team |
| 5. Sales | Source complete, not built | Deals board and table, tasks with calendar, activities, notes |
| 6. Analytics | Source complete, not built | Dashboard, reports, global search, CSV |
| 7. Quality | Partial | Backend and frontend tests written; not executed; see TESTING.md |

Known deviations: native drag-and-drop instead of dnd-kit; CSS transitions instead of Motion; no TypeScript (per spec).

Verification status: no phase has been compiled or run in the authoring environment. The first `mvnw test` and `npm run build` are the verification gate.
