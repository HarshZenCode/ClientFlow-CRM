# Security

- **Authentication:** JWT access token (15 min) in `CF_ACCESS` cookie (HttpOnly, SameSite=Lax, Secure in prod, path `/api`). Opaque refresh token (48 random bytes, 7 days) in `CF_REFRESH` cookie (HttpOnly, path `/api/v1/auth`). Only the SHA-256 hash of the refresh token is stored.
- **Rotation and reuse detection:** each refresh revokes the presented token. Presenting a revoked token revokes all of the user's sessions and bumps the token version.
- **Session invalidation:** password change, password reset, and deactivation increment `token_version` (checked on every request) and revoke refresh tokens. Deactivated users are rejected on every request.
- **Passwords:** BCrypt, strength 12. Hashes are never serialised.
- **CSRF:** Spring Security CSRF with cookie repository (`XSRF-TOKEN`, readable by JS) and header `X-XSRF-TOKEN`. Disabled nowhere.
- **CORS:** explicit origins from `CORS_ALLOWED_ORIGINS`; credentials allowed; no wildcard.
- **Rate limiting:** login endpoint only, 10 attempts per minute per remote address (in-memory; use a shared store if running several instances).
- **Authorization:** `AccessPolicy` for record ownership; `@PreAuthorize`-free admin checks via `requireAdmin` in services. Frontend route guards are convenience only.
- **Input:** Jakarta Bean Validation on every request DTO; sort fields whitelisted; uploads limited to 1 MB and 500 CSV rows.
- **Output:** no stack traces, SQL, or internal messages in responses. CSV cells starting with `= + - @` are prefixed with an apostrophe to block formula injection.
- **Secrets:** only from environment variables. Dev seed password is a local demo value and the seed never runs under the `prod` profile.
- **Known limits:** no email-based password reset or MFA (out of scope); no HTTP security headers beyond Spring defaults; the reverse proxy should add HSTS and TLS.
