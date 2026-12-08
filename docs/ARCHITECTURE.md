# Architecture

Monorepo with two independent applications.

- **backend/**: Spring Boot 3.3 REST API on Java 21. Layers: controller → service → repository → PostgreSQL. Controllers accept and return DTO records only; JPA entities never leave the service layer.
- **frontend/**: React 18 single-page app built with Vite. Server state lives in TanStack Query; forms use React Hook Form with Zod; styling is Tailwind CSS with CSS-variable design tokens for light and dark themes.

Development: Vite serves the UI on :5173 and proxies `/api` to Spring Boot on :8080, so the browser sees one origin and HttpOnly cookies and CSRF tokens work without CORS relaxation.

Cross-cutting rules:
- Ownership is enforced in `security/AccessPolicy`, called from services. The UI only hides controls.
- Multi-step writes (lead conversion, stage changes with activity logging) run inside one `@Transactional` method.
- Money uses `BigDecimal` with `NUMERIC(14,2)` columns. Timestamps are stored in UTC.
- Errors are normalised by `GlobalExceptionHandler` into one JSON shape; stack traces are logged, never returned.
