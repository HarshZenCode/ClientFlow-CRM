# ClientFlow CRM

A full-stack Customer Relationship Management application for small businesses and startups.

- **Backend:** Java 21, Spring Boot 3.3, Spring Security (JWT in HttpOnly cookies, CSRF, BCrypt), Spring Data JPA, Flyway, PostgreSQL, springdoc OpenAPI (Swagger UI).
- **Frontend:** React 18, Vite, JavaScript (no TypeScript), Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form with Zod, Recharts, Sonner, Lucide icons.

> **Verification status:** This source tree was generated without compiling or running it. Nothing here has been built, started, or tested by the author. Follow the steps below on your machine; if a build step fails, the error output will identify the file to fix. Section 12 lists the parts that still need your verification.

---

## 1. Features

| Area | What is included |
|---|---|
| Authentication | Login, logout, current user, password change, refresh-token rotation with reuse detection, session expiry handling, login rate limiting, account activation and deactivation |
| Dashboard | KPI cards, monthly revenue, lead conversion, pipeline by stage, lead sources, recent activity, upcoming tasks, recently added customers, team performance. Date filters: last 7 days, last 30 days, this month, this quarter, this year, custom range |
| Leads | Create, edit, archive, search, filter by status/source/priority/owner, sort, server-side pagination, CSV export, CSV import with per-row validation and duplicate detection, notes, activities, follow-up dates, assignment (admin), status changes, transactional conversion to a customer with optional deal, duplicate-email check before conversion |
| Customers | Create, edit, archive, status changes, search and filters, pagination, CSV export, detail page with Overview, Deals, Activities, Tasks and Notes tabs |
| Companies | Create, edit, archive (admin), search, industry filter, detail page with customers, deals, won value and activity |
| Deals and pipeline | Kanban board with column totals, drag-and-drop between stages plus an accessible stage menu on every card, table view, stage transition validation, loss reason required, optimistic update rolled back on failure, BigDecimal money |
| Tasks | Create, complete, archive, filter by status/priority/overdue, upcoming tasks, overdue computed from due date and status |
| Activities and notes | Record calls, meetings, emails, follow-ups and notes. System activities for conversion, assignment, stage changes, status changes and task completion |
| Reports | Sales (booked revenue, won/lost, win rate, average deal size, stage distribution, monthly trend), leads (conversion, by source and status), performance per representative, CSV export for each |
| Team (admin) | Create users, change roles, activate and deactivate, reset password (one-time temporary password), last-administrator protection |
| Settings | Profile, password change, theme (light, dark, system), rows per page |
| Search | Global search (Ctrl+K) across authorised leads, customers, deals and companies |
| Seed data | Development-only sample users, companies, customers, leads, deals, tasks, activities and notes, inserted through JPA only when the users table is empty |

**Roles**

| Capability | ADMIN | SALES_REP |
|---|---|---|
| See all leads, customers, deals, tasks | Yes | Only records assigned to them |
| Create records | Yes | Yes (assigned to themselves) |
| Assign leads and deals to others | Yes | No |
| Archive companies | Yes | No |
| Team management, password resets | Yes | No |
| Company records (shared workspace) | Read and write | Read and write |
| Own profile and password | Yes | Yes |
| Reports | Whole team | Own performance only |

Access rules are enforced in the backend (`AccessPolicy`), not only in the UI.

---

## 2. Project layout

```
ClientFlow-CRM/
├── backend/            Spring Boot application (Maven)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd Maven bootstrap scripts (download Maven 3.9.9 on first run)
│   └── src/
│       ├── main/java/com/clientflow/crm/
│       │   ├── config/        Security, CORS, OpenAPI, configuration properties
│       │   ├── controller/    REST endpoints under /api/v1
│       │   ├── service/       Business rules and transactions
│       │   ├── repository/    Spring Data repositories
│       │   ├── entity/        JPA entities
│       │   ├── dto/           Request and response records with validation and Swagger examples
│       │   ├── security/      JWT, cookies, CSRF handler, rate limiting, access policy
│       │   ├── exception/     Consistent error responses
│       │   ├── enums/         Statuses and categories
│       │   ├── util/          CSV, date ranges, pagination whitelist
│       │   └── seed/          Development sample data
│       ├── main/resources/
│       │   ├── application.yml, application-dev.yml, application-prod.yml
│       │   └── db/migration/V1__init_schema.sql
│       └── test/           JUnit 5 and Mockito tests, MockMvc integration test (H2)
├── frontend/           React application (Vite)
│   ├── package.json, vite.config.js, tailwind.config.js
│   └── src/            api, components, features, hooks, routes, utils, tests
├── docs/
│   ├── ARCHITECTURE.md, API.md, SECURITY.md, DATABASE.md, TESTING.md, IMPLEMENTATION_PROGRESS.md
│   ├── ER-DIAGRAM.md   Mermaid entity relationship diagram
│   └── samples/sample-leads-import.csv
├── .env.example
├── .gitignore
└── README.md
```

---

## 3. Prerequisites (Windows 11)

Install these first. Use the default options unless noted.

1. **Java 21 JDK** — Eclipse Temurin 21 (`https://adoptium.net`). Verify in a new PowerShell window:
   ```powershell
   java -version
   ```
   It must report version 21. The JDK (not only the JRE) is required so `javac` is available.
2. **Node.js LTS** — version 20.19 or newer, or 22.x (`https://nodejs.org`). Verify:
   ```powershell
   node -v
   npm -v
   ```
3. **PostgreSQL 16** — EnterpriseDB installer (`https://www.postgresql.org/download/windows/`). Remember the superuser (`postgres`) password you set. Keep the default port **5432**. Optional: pgAdmin, installed with PostgreSQL.
4. **Git** (optional) — only needed if you clone a repository.

You do **not** need Docker, a separate Maven installation (the wrapper downloads it), or any cloud account.

---

## 4. Step-by-step setup and run

Use one PowerShell window for the backend and a second for the frontend. Run every command from the project root unless a step says otherwise.

### Step 1 — Extract the project

```powershell
Expand-Archive -Path "$HOME\Downloads\ClientFlow-CRM.zip" -DestinationPath "C:\Projects" -Force
cd C:\Projects\ClientFlow-CRM
```

### Step 2 — Create the database and an application user

Open **SQL Shell (psql)** from the Start menu (or run `psql -U postgres` in PowerShell) and enter the superuser password. Then run:

```sql
CREATE USER clientflow_app WITH PASSWORD 'ChooseAStrongDbPassword!1';
CREATE DATABASE clientflow_crm OWNER clientflow_app;
\q
```

Replace the password with your own. Do not reuse the postgres superuser for the application.

Check the connection (optional):

```powershell
psql -h localhost -p 5432 -U clientflow_app -d clientflow_crm -c "select 1;"
```

### Step 3 — Set environment variables for this PowerShell session

Spring Boot reads secrets from environment variables. Set them in the **backend** PowerShell window before running the backend. They last until you close that window.

Generate a JWT secret (run once, then copy the output):

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

Set the variables (replace the placeholder values):

```powershell
$env:DB_PASSWORD   = "ChooseAStrongDbPassword!1"
$env:JWT_SECRET    = "paste-the-48-character-secret-here"
$env:SEED_PASSWORD = "ClientFlowDev!2026"
```

`SEED_PASSWORD` is the password for the demo accounts created in development. Use any value you like for local use. `.env.example` lists every variable for reference; PowerShell does not load that file automatically.

### Step 4 — Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

What happens on the first run:

1. The wrapper downloads Maven 3.9.9 into `backend\.mvnw` cache folders (`.mvn\wrapper`).
2. Maven downloads Spring Boot and other dependencies (several minutes on first run).
3. Flyway creates all tables from `V1__init_schema.sql`.
4. The development seed inserts sample data (only when the `users` table is empty).
5. The server starts on **http://localhost:8080**.

Wait for the line `Started CrmApplication`. Leave this window open.

Quick checks, in a **new** PowerShell window:

```powershell
Invoke-RestMethod http://localhost:8080/api/v1/health
```

The response should contain `"status": "UP"`. The API documentation is at **http://localhost:8080/swagger-ui.html**.

### Step 5 — Start the frontend

Open a **second** PowerShell window:

```powershell
cd C:\Projects\ClientFlow-CRM\frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Use `localhost` (not `127.0.0.1`) so that the browser treats the frontend and API as the same site for cookies.

If PowerShell reports that `npm.ps1` cannot be loaded because scripts are disabled, run this once and retry:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Or use `npm.cmd install` and `npm.cmd run dev`.

### Step 6 — Sign in

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@clientflow.local` | the value of `SEED_PASSWORD` (default in the dev profile: `ClientFlowDev!2026`) |
| Sales representative | `rahul.sharma@clientflow.local` | same password |
| Sales representative | `priya.nair@clientflow.local` | same password |

These accounts exist only in the development seed. Change the password in **Settings** after your first sign-in if you keep this database.

### Step 7 — Try the main workflow

1. As the administrator, open **Team Members** and add a sales representative.
2. Open **Leads**, create a lead, then open it and set its status to **Qualified**.
3. Click **Convert to customer**. Optionally create a deal in the same step.
4. Open **Deals**, drag the deal to **Negotiation**, then to **Won** (enter nothing; won needs no reason).
5. Open **Reports** and **Overview** to see the revenue update.
6. Open **Tasks**, create a follow-up, and mark it complete.
7. Press **Ctrl+K** and search for a name.
8. Refresh the browser and restart the backend: the data remains.

---

## 5. Running the tests

Backend (JUnit 5, Mockito, MockMvc with an in-memory H2 database in PostgreSQL mode, so no production data is touched):

```powershell
cd backend
.\mvnw.cmd test
```

Frontend (Vitest and React Testing Library):

```powershell
cd frontend
npm test
```

Test files: `backend/src/test/java/...` and `frontend/src/**/*.test.jsx`.

---

## 6. Production build

Backend — builds an executable JAR (tests run first; add `-DskipTests` to skip them):

```powershell
cd backend
.\mvnw.cmd clean package
java -jar target\clientflow-crm-1.0.0.jar
```

Run it with production settings (the `prod` profile disables Swagger and the seed, and requires secure cookies):

```powershell
$env:SPRING_PROFILES_ACTIVE = "prod"
$env:COOKIE_SECURE = "true"
$env:CORS_ALLOWED_ORIGINS = "https://your-domain.example"
java -jar target\clientflow-crm-1.0.0.jar
```

`COOKIE_SECURE=true` requires HTTPS. Terminate TLS in a reverse proxy in front of the application.

Frontend — static files in `frontend\dist`:

```powershell
cd frontend
npm run build
npm run preview
```

Serve `dist` from the same origin as the API (for example through the reverse proxy routing `/api` to port 8080), so that the same-origin cookie and CSRF setup works.

---

## 7. Configuration reference

| Variable | Required | Purpose |
|---|---|---|
| `DB_PASSWORD` | Yes | PostgreSQL password for `DB_USERNAME` |
| `JWT_SECRET` | Yes | HMAC key for access tokens, minimum 32 characters |
| `DB_URL` | No | Default `jdbc:postgresql://localhost:5432/clientflow_crm` |
| `DB_USERNAME` | No | Default `clientflow_app` |
| `COOKIE_SECURE` | No | `true` in production (HTTPS only). Default `false` |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated list. Default `http://localhost:5173` |
| `SEED_ENABLED` / `SEED_PASSWORD` | No | Development sample data. Dev profile enables it |
| `SWAGGER_ENABLED` | No | Default `true`; `false` in the prod profile |
| `SERVER_PORT` | No | Default `8080` |

Active profile: `dev` for development (`-Dspring-boot.run.profiles=dev`), `prod` for production.

---

## 8. Swagger and API testing

Open **http://localhost:8080/swagger-ui.html** after starting the backend.

1. Call `POST /api/v1/auth/login` with the sample body. The browser stores the `CF_ACCESS` and `CF_REFRESH` cookies.
2. For state-changing requests (POST, PUT, PATCH, DELETE), CSRF protection needs the `X-XSRF-TOKEN` header. Copy the value of the `XSRF-TOKEN` cookie from your browser's developer tools (Application → Cookies → localhost), click **Authorize** in Swagger, and paste it into the **csrf** field.
3. Try endpoints from the list. Every request schema has a readable example.

Main endpoints (all under `/api/v1`):

| Group | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password` |
| Dashboard | `GET /dashboard/summary`, `/revenue`, `/pipeline`, `/activities` |
| Leads | `GET/POST /leads`, `GET/PATCH/DELETE /leads/{id}`, `POST /leads/{id}/convert`, `PATCH /leads/{id}/assign`, `GET /leads/export`, `GET /leads/import/template`, `POST /leads/import` |
| Customers | `GET/POST /customers`, `GET/PUT/DELETE /customers/{id}`, `PATCH /customers/{id}/status`, `GET /customers/export` |
| Companies | `GET/POST /companies`, `GET/PUT/DELETE /companies/{id}`, `GET /companies/industries` |
| Deals | `GET/POST /deals`, `GET /deals/board`, `GET/PATCH /deals/{id}`, `PATCH /deals/{id}/stage` |
| Tasks | `GET/POST /tasks`, `GET /tasks/upcoming`, `PATCH /tasks/{id}`, `PATCH /tasks/{id}/complete`, `DELETE /tasks/{id}` |
| Activities | `GET/POST /activities`, `GET/POST /notes`, `DELETE /notes/{id}` |
| Reports | `GET /reports/sales`, `/leads`, `/performance` and `/export` variants |
| Users | `GET/POST /users`, `PATCH /users/{id}`, `POST /users/{id}/reset-password`, `GET /users/options`, `PATCH /profile` |
| Other | `GET /search?q=`, `GET /health` |

Paginated list responses use this shape:

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 0, "size": 10, "totalElements": 0, "totalPages": 0 }
}
```

Errors use `{ "success": false, "message": "...", "errors": { "field": "message" }, "timestamp": "..." }`. Stack traces and SQL messages are never returned.

---

## 9. Metric definitions

- **Revenue (booked):** sum of amounts of deals in the WON stage whose actual close date is in the period. Collected payments are not tracked in this version.
- **Won / lost deals:** deals closed in the period (actual close date).
- **Win rate:** won ÷ (won + lost), for deals closed in the period.
- **Average deal size:** booked revenue ÷ won count.
- **Open pipeline:** amounts of currently open deals.
- **Conversion rate:** leads created in the period whose status is CONVERTED ÷ leads created in the period.
- **Overdue follow-ups:** open tasks past their due date, plus open leads whose follow-up date has passed.
- **Stage distribution:** current stage of deals created or closed in the period.

---

## 10. Security summary

- Passwords hashed with BCrypt (cost 12). Hashes and tokens are never returned by any endpoint.
- Access token: short-lived JWT in an HttpOnly, SameSite=Lax cookie (`CF_ACCESS`, 15 minutes). Refresh token: random 256-bit value in an HttpOnly cookie restricted to `/api/v1/auth` (`CF_REFRESH`, 7 days); only its SHA-256 hash is stored.
- Refresh tokens rotate on each use. Reusing a revoked token revokes all of that user's sessions.
- Changing a password, deactivating a user, or resetting a password invalidates existing sessions through a token version and revocation.
- CSRF protection on all state-changing requests using the double-submit cookie pattern (`XSRF-TOKEN` cookie, `X-XSRF-TOKEN` header). It is not disabled anywhere.
- Explicit CORS origins with credentials. No wildcard origins.
- Login rate limit: 10 attempts per minute per client address.
- All request bodies are validated (Jakarta Bean Validation). Entities are never exposed directly; DTO records are the only input and output shapes, which prevents mass assignment.
- Sort fields are whitelisted. CSV exports neutralise spreadsheet formula injection. CSV imports are limited to 1 MB and 500 rows.
- Secrets come from environment variables. Development defaults are limited to the seed password, and seeding never runs in the prod profile.

---

## 11. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `JWT_SECRET` or `DB_PASSWORD` "could not resolve placeholder" | The variable is not set in the backend PowerShell window. Set it again (Step 3). |
| `password authentication failed for user "clientflow_app"` | The password in `$env:DB_PASSWORD` differs from the one used in Step 2. |
| `Port 8080 was already in use` | Another process uses the port. Stop it, or set `$env:SERVER_PORT = "8081"` and update `vite.config.js` proxy target to match. |
| `Flyway ... checksum mismatch` | You edited an applied migration. Create a new `V2__...sql` file instead, or drop and recreate the local database in development. |
| Login returns 401 for a correct password | Check the email spelling, and confirm the seed ran (the backend log says "Seeded development data"). The seed only runs once, on an empty `users` table. |
| Actions return 403 "Invalid CSRF" or do nothing | Reload the frontend so the `XSRF-TOKEN` cookie is issued. Use `localhost`, not `127.0.0.1`. |
| Frontend loads but API calls fail | The backend is not running, or Vite cannot reach port 8080. Check the backend window. |
| Maven download fails on first run | Check your internet connection or proxy settings. You can install Maven manually and run `mvn spring-boot:run` instead. |
| `javac` not found | You installed a JRE, not a JDK. Install Temurin 21 JDK and reopen PowerShell. |

---

## 12. Known limitations and items still to verify

Verify these on your machine before relying on the application:

1. **Compile and run.** The backend and frontend were written without being compiled. Run `.\mvnw.cmd test` and `npm run build` first and fix any reported issue.
2. **Maven wrapper.** `mvnw.cmd` bootstraps Maven 3.9.9 directly rather than using the standard Maven Wrapper JAR. It works without the wrapper JAR, but it is not byte-identical to a `mvn wrapper:wrapper` output.
3. **Cookie and CSRF flow in the browser.** Verify login, token refresh after the 15-minute expiry, and logout in Chrome or Edge.
4. **Responsive layout.** The layout is built with Tailwind breakpoints (mobile card lists, desktop tables, collapsible sidebar, mobile navigation drawer). Test at 320, 390, 768, 1024 and 1440 pixels.
5. **Scope decisions to be aware of:**
   - The Kanban board uses native HTML5 drag-and-drop instead of dnd-kit, and an accessible stage menu is provided on every card. Keyboard users use the menu.
   - Animations use CSS transitions rather than the Motion library.
   - The task calendar is a read-only month view; complete and edit tasks from the list view.
   - Deals cannot be deleted, to keep revenue history intact. Move them to Lost instead.
   - Editing a lead's fields does not clear optional values (blank fields are not sent). Clear them through the API if needed.
   - Global search and the dashboard aggregate in memory over the records a user can see. This suits a small CRM; for large datasets, move these to database queries.
   - CSV import commits valid rows and reports rejected rows; it does not roll back the whole file.
   - Account email verification and password reset by email are out of scope, as specified.
6. **Frontend tests** cover formatting, UI primitives, the login form and route protection. They are a starting point, not full coverage of every feature.
7. **Backend tests** cover authentication flows, access policy rules, stage transition rules, date ranges and CSV utilities. Service tests for lead conversion, CSV import and revenue summation are included (`LeadServiceTest`, `RevenueTest`). Dashboard KPI arithmetic and last-administrator protection still need tests; see `docs/TESTING.md`.

---

## 13. Licence and attribution

Application code for ClientFlow CRM. Third-party libraries are used under their own licences.

---

## Admin console, enquiries and live statistics

**Administrator sign-in (development only).** With the `dev` profile, the backend creates this account at startup if it does not exist:

- Email: `admin@gmail.com`
- Password: `pass@1234`

Both values come from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Set your own values in the backend PowerShell window before starting, and never use the development defaults in production. The password is kept on the server and is never sent to the browser.

**Where things are**

- `/` (home): live website statistics with charts, refreshed every 30 seconds, and an enquiry form. A floating "Send an enquiry" button on every public page opens the same form.
- `/admin` (administrators): live overview with KPIs, a six-month chart of enquiries and connections, a stage donut, lead sources, follow-ups, latest signups, and recent inquiries. Refreshes every 10 seconds.
- `/admin/inquiries`: every lead and enquiry with stage tabs (New, Assigned, Connected, Not connected, Follow-ups, Converted, Lost), search, owner assignment, call logging (connected or not connected, with notes and a follow-up date), and a detail view.
- `/team`: all users, with role, status and password reset.
- Settings, sign-out and profile are in the sidebar and the top bar.

**How the stages are computed.** An inquiry is `CONVERTED` or `LOST` when its lead status says so. Otherwise it takes the outcome of its latest call (`CONNECTED` or `NOT_CONNECTED`). With no call, it is `ASSIGNED` if it has an owner and `NEW` if not. A follow-up is counted while the inquiry has a follow-up date and is still open.

**Live updates** use polling (every 10 to 30 seconds). Real-time push is not implemented.

**Database.** Migration `V2__inquiries_and_calls.sql` adds `topic` and `message` to leads and the `lead_calls` table. Flyway applies it on startup.

**Spam protection.** Enquiries are rate limited to five per minute per address. A hidden honeypot field silently discards most bot submissions.
