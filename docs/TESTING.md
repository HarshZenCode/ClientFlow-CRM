# Testing

## Backend (JUnit 5, Mockito, Spring MockMvc, H2 in PostgreSQL mode)
Run: `cd backend` then `.\mvnw.cmd test`

| Test | What it covers |
|---|---|
| `AuthIntegrationTest` | Anonymous access rejected; wrong password message; login sets HttpOnly cookie; `/auth/me` returns no hash; refresh rotation and reuse rejection |
| `AccessPolicyTest` | Admin vs representative ownership rules |
| `LeadServiceTest` | Conversion of qualified leads; rejection of unqualified and already-converted leads; duplicate email blocking and `force`; CSV row-level errors; non-CSV rejection |
| `DealStageTest` | Terminal stages and stage transition rules |
| `RevenueTest` | BigDecimal summation is exact |
| `UtilTest` | CSV escaping and formula-injection protection, CSV parsing, date ranges |

Not yet covered by automated tests: DashboardService KPI arithmetic over mixed data sets, ReportService conversion-rate edge cases, last-administrator protection in UserService, and end-to-end browser flows. Add these before production use.

## Frontend (Vitest, React Testing Library)
Run: `cd frontend` then `npm test`

Covers: formatting helpers, UI primitives (status text, loading button, empty state, dialog Escape handling), login form validation and submission, protected-route redirects.

## Manual verification checklist
1. Sign in as admin; create a representative; create a lead; assign it.
2. Sign in as the representative; qualify the lead; convert it with a deal.
3. Move the deal through stages; mark it won; confirm the dashboard revenue updates.
4. Create and complete a task; check the calendar view shows it.
5. Export leads and reports as CSV; open in Excel.
6. Refresh the browser and restart the backend; data persists.
7. Check layouts at 320, 390, 768, 1024 and 1440 px.
