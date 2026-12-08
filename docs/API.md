# REST API reference

Base path `/api/v1`. Interactive reference: Swagger UI at `/swagger-ui.html` (dev profile).

## Conventions
- Single results: `{ "success": true, "message": "...", "data": {...} }`
- Lists: `{ "success": true, "data": [...], "pagination": { "page", "size", "totalElements", "totalPages" } }`
- Errors: `{ "success": false, "message": "...", "errors": { "field": "..." }, "timestamp": "..." }`
- Pagination: `page` (0-based), `size` (max 100), `sort=field,asc|desc` (whitelisted fields only).
- State-changing requests require header `X-XSRF-TOKEN` matching the `XSRF-TOKEN` cookie. `POST /auth/login` is included.

## Endpoints
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | /auth/login | public | Rate limited: 10 per minute per address |
| POST | /auth/refresh | public (cookie) | Rotates refresh token |
| POST | /auth/logout | any | Revokes refresh token |
| GET | /auth/me | any | |
| POST | /auth/change-password | any | Signs out other sessions |
| GET/POST | /leads | scoped | Filters: q, status, source, priority, assignedTo, archived |
| GET/PATCH/DELETE | /leads/{id} | scoped | DELETE archives |
| POST | /leads/{id}/convert | scoped | Body `{force, deal?}`; transactional |
| PATCH | /leads/{id}/assign | admin | Body `{assignedToId}` |
| GET | /leads/export, /leads/import/template | scoped | CSV |
| POST | /leads/import | scoped | multipart `file`, max 1 MB, 500 rows |
| GET/POST | /customers | scoped | |
| GET/PUT/DELETE | /customers/{id} | scoped | DELETE archives |
| PATCH | /customers/{id}/status | scoped | |
| GET | /customers/export | scoped | CSV |
| GET/POST | /companies | any | |
| GET/PUT/DELETE | /companies/{id} | any / admin for DELETE | DELETE archives |
| GET | /companies/industries | any | |
| GET/POST | /deals | scoped | |
| GET | /deals/board | scoped | Kanban columns with totals |
| GET/PATCH | /deals/{id} | scoped | Closed deals are read-only |
| PATCH | /deals/{id}/stage | scoped | Body `{stage, lostReason?}`; LOST needs reason |
| GET/POST | /tasks | scoped | Filters incl. overdue, dueFrom, dueTo |
| GET | /tasks/upcoming | scoped | `days` parameter |
| PATCH | /tasks/{id} | scoped | |
| PATCH | /tasks/{id}/complete | scoped | Writes TASK_COMPLETED activity |
| DELETE | /tasks/{id} | scoped | Archives |
| GET/POST | /activities | scoped | GET without params = recent feed |
| GET/POST | /notes, DELETE /notes/{id} | scoped | Delete: author or admin |
| GET | /dashboard/summary, /revenue, /pipeline, /activities | scoped | `range`, `from`, `to` |
| GET | /reports/sales, /leads, /performance | scoped | `/export` variants return CSV |
| GET/POST | /users | admin | |
| PATCH | /users/{id} | admin | Last active admin protected |
| POST | /users/{id}/reset-password | admin | Returns one-time temporary password |
| GET | /users/options | any | Active users for dropdowns |
| PATCH | /profile | any | |
| GET | /search?q= | scoped | Minimum 2 characters |
| GET | /health | public | |

"scoped" means administrators see all records and sales representatives see records assigned to them.
