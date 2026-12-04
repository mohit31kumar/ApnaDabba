# ApnaDabba

Turborepo/npm workspaces monorepo for the ApnaDabba tiffin-delivery platform. `refactor` is the stabilization branch; production remains on `main`.

## Implemented workspaces

- `apps/server` — Express 5 and TypeScript, MySQL, Sequelize 6, Umzug, feature-owned models/repositories
- `apps/legacy-web` — Next.js 16 transitional frontend (to be replaced with React + Vite in Phase 05)
- `packages/shared`, `packages/typescript-config`, `packages/eslint-config`

## Local development

Use Node.js 22, npm 10.9.2 and a **new disposable** MySQL 8 database. Copy `apps/server/.env.example` to `apps/server/.env` and set a strong local `JWT_SECRET` and `DATABASE_URL`. Never use production database credentials for development or tests.

```sh
npm ci
npm run db:migrate --workspace=@apnadabba/server
npm run db:verify --workspace=@apnadabba/server
npm run build
npm run typecheck
npm run lint
npm run dev
```

Server health check: `http://localhost:5000/health`; transitional Next.js frontend: `http://localhost:3000`.

Run just the API with `npm run dev -- --filter=@apnadabba/server` or the web client with `npm run dev -- --filter=@apnadabba/legacy-web`.

**Database safety:** `db:migrate` initializes a fresh MySQL schema. It is not an upgrade strategy for a populated production database; do not run it against live data. Never use destructive Sequelize sync or force options.

## Verification

GitHub Actions tests the refactor with a disposable MySQL 8 service: workspace build, TS, ESLint, Umzug migration, 22-model column parity, integrated service flows, and HTTP/API smoke tests. The service and HTTP test runners require the `CI=true` guard and must never target production databases.

## Backend security

The API requires revocable bearer sessions, validates request payloads with Zod, enforces current roles and ownership, restricts browser origins and exposes `/health` and `/ready`. A temporary password must be changed through `POST /api/v1/auth/change-password` before accessing protected business routes. A password change or logout revokes active sessions. See [Phase 04 security and API contracts](docs/phase-04-security.md) for security controls, release constraints and test coverage.

## Documentation

- [Phase 03 Sequelize migration and safety](docs/phase-03-migration.md)
- [Phase 02 feature-based architecture](docs/phase-02-architecture.md)
- [Official technology stack](docs/TECHSTACK.md)
- [Business flows](docs/module-flows.md)
- [Phase 01 baseline](docs/phase-01-baseline.md)
- [Security remediation](docs/security-remediation.md)
