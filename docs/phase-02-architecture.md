# Phase 02 — feature-based monorepo

Existing server and Next.js client relocated to apps/server and apps/legacy-web. Existing routes and business logic retained; relative imports rewritten for backend and alias imports for web. Next.js route files delegate to feature views. Auth store and guard belong to auth; delivery API belongs to deliveries; shared layouts and UI remain shared. Backend feature modules: admin, auth, customers, deliveries, subscriptions, users. Buffer service stays in subscriptions. Database adapter is infrastructure/database; cron is jobs. Plans, drivers, wallets, addresses and tiffins will be separated when actual implementation is migrated, not created as empty folders. Repository extraction deferred to Sequelize migration.

npm workspaces and Turbo configured. Shared role contract with Zod, TypeScript and ESLint config packages added. Shared contract adoption by applications deferred to avoid changing legacy behavior. Node 22 and npm 10.9.2 selected. Existing per-app locks removed to avoid competing locks; root lock generation requires network access. Prettier configured without reformatting legacy files. Existing database schema/migration unchanged. Admin and Expo apps intentionally deferred.

## Verification

Static import mapping checked during relocation. Local environment cannot resolve GitHub or npm registry; no npm install, generated root lockfile, compilation, lint or runtime tests verified. Do not treat phase as fully verified. Run npm install from root, commit generated lock, run build/typecheck/lint, and smoke-test existing routes using a disposable database. No production deployment or database changes. Phase 01 credential remediation remains pending.
