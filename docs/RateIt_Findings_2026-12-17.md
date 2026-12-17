# RateIt findings: 2026-12-17

Hosting preflight review by Jules (Claude). Merge to main approved by Ray.

## State

- `main` moved from `d889a9c` to `be5c924` (fast-forward), which brings in the hosting preparation (`9f24194`) and the two fixes below.
- No deployment found in the repository. `fly.toml` has no app or region set yet.

## Findings and fixes

| Finding | Fix in `be5c924` | Evidence (local API, production mode) |
|---|---|---|
| The login limiter counted by connection address. Behind a hosting proxy all visitors would share one count, so a stranger could lock the admin out. | Counts per visitor, using the header named by `CLIENT_IP_HEADER` (`fly-client-ip` in `fly.toml`). | One visitor blocked after 10 bad logins; a second visitor logged in. |
| Shopper reports had no limit on number or size. | 5 per visitor per 15 minutes, known report types only, 2,000 characters, 16 KB body. | Sixth report refused (429), junk refused (422), oversized refused (413), admin read back exactly 5. |

## Checks that passed

- Build, and type checks for the API, admin dashboard and extension.
- 13 verdict engine tests and 5 new request guard tests.
- Fresh database from the checked-in migrations, admin bootstrap, login, merchant list, unknown domain (404), no access without a login (401).
- The extension manifest grants only the configured API origin.

## Not yet proven

- The Docker image, Fly.io, Turso and Cloudflare Pages.
- The lockout fix with real Fly.io headers. Visitor addresses were simulated locally.
- Limits are held in memory: they reset on restart, apply per machine, and do not stop a coordinated attack from many addresses.

## Next steps

| Step | Acceptance test |
|---|---|
| 2. Set up Fly.io, Turso and Cloudflare; Ray enters the secrets | The API boots, reads the hosted database, and passes the lockout test |
| 3. Load the database, then back up and restore | The restored copy matches |
| 4. Run the full chain | The extension shows a verdict from the live API |
