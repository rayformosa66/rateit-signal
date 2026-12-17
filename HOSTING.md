# Hosting Guide

## Requirements

### HTTPS is mandatory

All three components **must** run over HTTPS in production:

- The **API** (`apps/api`) — required so the extension can make secure fetch calls and so admin sessions cannot be intercepted.
- The **admin dashboard** (`apps/admin-web`) — handles JWTs and admin credentials.
- The **browser extension** — Chrome and Firefox block mixed-content requests; the extension popup will fail silently if `VITE_API_BASE` points to an HTTP URL while the browser enforces HTTPS.

Use a reverse proxy (nginx, Caddy) or a platform that provisions TLS automatically (Railway, Render, Fly.io). Do not expose the Node HTTP server directly.

---

## Environment Variables

### `apps/api` — copy `.env.example` to `.env` and fill in all values

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | **Yes (prod)** | Libsql connection string, read by the API, the seed script and the Prisma CLI. Use `file:./dev.db` locally (relative paths resolve from `apps/api`); use a hosted libsql/Turso URL in production. The server **throws at startup** if this is missing in production. |
| `DATABASE_AUTH_TOKEN` | If hosted | Auth token for a hosted libsql/Turso database. Not needed for a local file. |
| `JWT_SECRET` | **Yes (prod)** | Random secret used to sign admin JWTs. Generate with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. The server **throws at startup** if this is missing in production. |
| `ALLOWED_ORIGINS` | **Yes (prod)** | Comma-separated list of allowed CORS origins, e.g. `https://admin.yourdomain.com`. Defaults to `*` (dev only). |
| `NODE_ENV` | Yes (prod) | Set to `production` to enable all production guards. |
| `CLIENT_IP_HEADER` | Behind a proxy | Header the host sets with the visitor's real IP, used for rate limiting. `fly.toml` sets `fly-client-ip`. Leave unset if no proxy sets it: visitors could forge it. |
| `PORT` | No | API listen port. Defaults to `3001`. |

### `apps/extension` — copy `.env.example` to `.env` before building

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE` | Yes | Full URL of the RateIt API, e.g. `https://api.yourdomain.com`. Set at **build time** — baked into the extension bundle. |

### Production bootstrap and launch checklist

1. Use Node 24 and the workspace-pinned pnpm version. Build and test from the repo root. Keep host credentials out of Git, logs and client builds.
2. Prepare an isolated test database first. Apply the checked-in SQLite migration SQL in order using Turso's supported migration workflow. Prove it on disposable Turso before applying to production. Do not run Prisma's local SQLite migration workflow directly against hosted Turso.
3. **Never run the demo seed against hosted databases.** It is for local development only. Verify a fresh target has zero merchant verdicts. Once schema is in place, use the compiled `apps/api/dist/bootstrap-admin.js` with the intended database and privately injected `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`. It creates a single account without replacing existing ones or writing merchant data. Remove the bootstrap password from the execution environment after use.
4. API: use the root Dockerfile and the Fly configuration as a template. Select the exact app, region and organisation; confirm pricing and single-machine settings before deploying. When approved, request one warm shared 512 MB Machine and check the actual Machine count, TLS, and a database-backed smoke test. Do not treat a budget alert as a hard cap.
5. Admin dashboard: build the root workspace, then `pnpm --filter @rateit/admin-web build` with `VITE_API_BASE` set to the exact HTTPS API origin. Publish `apps/admin-web/dist` on Pages. Set API `ALLOWED_ORIGINS` to the exact approved Pages origin, not a wildcard.
6. Extension: build `pnpm --filter @rateit/extension build` with the same `VITE_API_BASE`; confirm the built manifest grants exactly that API origin. Load it unpacked for end-to-end testing. Do not publish to the store until approved.
7. Prove admin login, shopper lookup, unknown domain, report submission and admin report readback. Use only intentionally fictional .example records on a disposable test database. Verify backup/restore to a separate target and rehearse app rollback before approving public access.

## Security Notes

- **Rotate `JWT_SECRET`** immediately if you suspect it has been exposed. All existing sessions will be invalidated.
- **Do not persist bootstrap credentials** in deployment configuration or the repository.
- Login is rate-limited to 10 attempts, and shopper reports to 5, per visitor IP per 15 minutes. Counts are held in memory, so they apply per machine and reset on restart.
- Request bodies are capped at 16 KB on public endpoints and 256 KB on admin endpoints.
- `reviewedBy` on every assessment stores the `AdminUser.id` of the authenticated reviewer — not a placeholder.
