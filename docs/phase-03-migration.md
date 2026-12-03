# Phase 03 — Sequelize/MySQL Migration

## Status
Phase 03 database and service migration is implemented on `refactor`. A prior CI run (3842080) passed installation, builds, typecheck, lint, fresh MySQL 8 schema migration, model validation, and the service integration suite. Prisma source and packages were removed in the next change; verify the final cleanup CI before accepting release.

## Database architecture
- Sequelize 6 and mysql2, with native `Model.init()` in 22 feature-owned model files.
- Central association registration maps 24 foreign keys.
- Feature-level repositories use a Sequelize-backed query layer. Legacy query shapes are retained in the facade only; no Prisma runtime.
- Explicit Sequelize transactions protect multi-write operations. Atomic arithmetic uses SQL column updates rather than stale read/write values.
- Umzug tracks schema migrations through `SequelizeMeta`; `0001-initial` preserves the old physical MySQL DDL for **fresh databases only**.
- `sequelize.authenticate()` runs before HTTP listeners and cron initialization.

## Verification
Run from the workspace root:
```sh
npm ci
npm run build
npm run typecheck
npm run lint
npm run db:migrate --workspace=@apnadabba/server
npm run db:verify --workspace=@apnadabba/server
# Only on an isolated CI database
CI=true npm run db:integration --workspace=@apnadabba/server
```
GitHub Actions provisions disposable MySQL 8 and runs these steps on the `refactor` branch. Integration tests check registration/login, refresh-token rotation and reuse detection, admin audit transactions, plan/subscription creation, duplicate deliveries, skip balances, driver handover, wallet deductions, delivery reversal and read APIs.

## Deployment and data safety
- The fresh initialization migration **must never** be run against an existing live MySQL database. Do not use Sequelize `sync({force:true})` or `sync({alter:true})`.
- Production currently tracks `main`. Do not promote the refactor or switch Render's production branch before release review.
- Existing live data needs a separately verified, non-destructive migration baseline plan, backups, and staging validation before any production release.
- Runtime secrets (`DATABASE_URL`, `JWT_SECRET`) must remain in platform environment variables and must not be committed.
- The previous Prisma schema and migrations remain accessible in Git history; the initialization SQL is embedded in the Umzug migration.
