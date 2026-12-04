# Phase 04 — Backend Security, Authorization, and API Stabilization

## Scope and verification
This phase targets the **Express/TypeScript API** in the `refactor` branch. No production deployment, live database migration, or `main` branch change is authorized. GitHub Actions runs the workspace build/typecheck/lint, fresh MySQL+Umzug migration, model parity, real service integration tests, and HTTP contract/security smoke tests. Both server and whole-workspace dependency vulnerability audits are enforced.

## Authentication and sessions
- JWT access tokens: HS256 only, 15-minute expiry, fixed issuer and audience, explicit `token_use=access` and session UUID `sid`. Production requires a random JWT_SECRET >=32 UTF-8 bytes.
- Each access token points to an active row in `refresh_tokens`. Authorization checks the persisted session, expiry, user activity and current **database role** for every authenticated request. A forged/stale role claim cannot escalate privileges.
- Refresh tokens: 40 random bytes, hashed with SHA-256 before storage, 7-day expiration, rotated atomically inside a SQL transaction. Concurrent reuse fails. Rotation revokes the old session and its access token immediately.
- `POST /auth/logout` revokes the matching session; `POST /auth/logout-all` revokes all sessions. Password changes and admin deactivation also revoke all sessions. Historical JWTs without a `sid` are intentionally invalid, requiring login after release.
- Admin-created users must change their temporary password via `POST /api/v1/auth/change-password` (`current_password`, `new_password`) before business operations. Changing the password invalidates existing sessions, requiring a fresh login.
- Password hashing uses bcrypt; user input is validated with a maximum of 72 UTF-8 bytes because of bcrypt's effective password-byte limit.

## Authorization
- Strict roles: `ADMIN`, `CUSTOMER`, and `DELIVERY_BOY`. Administrators do **not** implicitly inherit customer/driver operations.
- Ownership guards support a fixed whitelist of resource/relationship types. A customer cannot read another customer's deliveries.
- Driver operations verify `driver_id` ownership inside their transactions, and driver delivery lists filter by the current driver's ID.
- Admin status changes are audited with actor ID; deactivating a user revokes their sessions. Administrators cannot deactivate themselves through the status endpoint.
- Public registration can only create CUSTOMER accounts.

## HTTP contract and validation
- Zod schemas validate known fields, UUIDs, precise YYYY-MM-DD calendar dates, finite GPS coordinates, bounded pagination, controlled role/status/slot enums, positive prices, nonnegative deposits, and body size limits.
- Extra body and query keys are rejected. Invalid input returns HTTP 400 `VALIDATION_ERROR` with field details. Auth failures return 401, permission failures 403, missing resources 404, and conflicts 409.
- Central error middleware never serializes raw exceptions/stack traces to clients. Sensitive data is not included in request logs. Every API response has an `X-Request-ID` header.
- Helmet security headers, disabled `X-Powered-By`, credentialed CORS restricted to exact configured origins, strict `CORS_ORIGIN` in production, 32 KiB body limit, and no-store auth responses.
- Auth endpoints use per-IP rate limits; these are process-local. A distributed rate-limit store is required before running multiple backend instances.

## Business consistency
- Subscription creation serializes by user and checks overlap inside the locked transaction.
- Delivery creation serializes buffer meal debits. Skip/delivery/failure and reset flows enforce state transitions under locks.
- Handover locks the subscription, delivery, tiffin tracker, wallet and tiffin boxes; checks wallet funds and box ownership before debit. Replays and concurrent delivery attempts cannot double-charge or overdraft.
- Buffer transition/expiration jobs re-check the locked row and are idempotent. Business dates and delivery cutoffs use an explicit IANA timezone (default `Asia/Kolkata`), independent of the hosting server's local timezone.
- Wallet ledger entries and changes to account balance are written atomically. Buffer meals are consumed from prepaid skipped-meal pool, not debited again from the wallet.
- Admin subscription status updates create an immutable audit record in the same transaction.

## Required environment
`DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `CORS_ORIGIN` (mandatory in production), optional `JWT_ISSUER`, `JWT_AUDIENCE`, and `BUSINESS_TIME_ZONE` (default `Asia/Kolkata`). Keep values in the deployment platform, never in Git. Production `CORS_ORIGIN` is comma-separated exact HTTPS origins. Native mobile requests without an `Origin` are allowed but must authenticate with a bearer token.

## Endpoint compatibility
Existing v1 URLs and main success response shapes are retained. The authentication change intentionally requires all old sessions to re-login. Client applications must support `PASSWORD_CHANGE_REQUIRED`. Existing clients currently receive bearer and refresh tokens in JSON; this preserves legacy compatibility. Phase 05/06 must move sensitive web credentials out of browser localStorage and implement coordinated HttpOnly-cookie/CSRF or equivalent secure session flows. **Do not represent the web client as fully hardened until that is complete.**

## Verification and deployment gates
```sh
npm ci
npm run build
npm run typecheck
npm run lint
npm run db:migrate --workspace=@apnadabba/server
npm run db:verify --workspace=@apnadabba/server
CI=true npm run db:integration --workspace=@apnadabba/server
CI=true npm run db:http --workspace=@apnadabba/server
npm audit --omit=dev --audit-level=high --workspace=@apnadabba/server
npm audit --audit-level=moderate
```
The CI database is disposable. Never run the fresh initial SQL migration against an existing production database. Release still requires explicit non-destructive data migration/baselining, backup and rollback plans, staging end-to-end tests with the frontend, env and CORS setup, and credential rotation from historical committed secrets. `main` and Render production remain unchanged.

## Known boundaries
- Rate limits are in-memory per instance until Redis-backed enforcement is added to a multi-instance topology.
- There is not yet a frontend HttpOnly-cookie migration; full browser session hardening belongs with the frontend replacement.
- Legacy APIs have no versioned OpenAPI specification yet; consumers should validate API contracts against CI smoke tests until it is introduced.
- Production live database upgrade and secrets rotation are operational gates, not authorized by this phase.

## Dependency remediation
The December 3, 2026 workspace audit reported critical Next.js and high Zod/PostCSS/Sharp advisories, plus moderate nodemon/minimatch and Sequelize/uuid advisories. Phase 04 upgrades Next.js to a patched 16.5 line, Zod to 4.6.7 or later, pins safe nodemon 3.1.11, and overrides Sequelize's transitive uuid to 11.1.1 or later. Full MySQL and API integration checks must pass after the dependency update. Do not downgrade Sequelize to obsolete 3.x in response to npm audit's suggested fix.

Dependency verification: The shared workspace also imported Zod 3; it now uses Zod 4. The repository enforces patched UUID globally (the only runtime dependent package is Sequelize). CI recreates a fresh npm lockfile from the manifests to prevent orphaned package versions from persisting, tests it with npm ci, and commits the verified root lockfile.

## Verification result (December 3, 2026)
Phase 04 implementation passed the GitHub Actions MySQL 8 migration, 22-model parity check, TypeScript, ESLint, application build, integration tests, HTTP authorization/security tests, production-backend dependency audit, and a workspace-wide `npm audit --audit-level=moderate` with **zero vulnerabilities at the time of the run**. The verified workflow is [47164848933](https://github.com/mohit31kumar/ApnaDabba/actions/runs/47164848933). Its lockfile job generated and committed a freshly resolved dependency graph after a clean `npm ci`, build, typecheck and lint pass. The resulting lockfile resolves Next.js 16.5.0, Zod 4.6.7 and uuid 11.1.1. The final documentation commit should also pass CI before considering the phase closed.

Phase 04 is a backend stabilization milestone, **not** a production release sign-off. The existing production database needs non-destructive migration baselining and staging checks; web and mobile client token-storage updates remain part of the subsequent frontend/mobile phases; historical secrets require rotation before any launch. No production service or live database was modified by Phase 04.
