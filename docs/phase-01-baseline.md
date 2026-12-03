# Phase 01 — reconciliation and baseline

Date: 2026-12-03. Working branch: refactor.

## Source selection

- Parent: main (95ccdafcf01d79ebd5c0eb22c65b69b351fefbba).
- Recovered coherent legacy application from deployment (50d50cc9c59994cc03f4e81f9a77038bbbb76498): MySQL Prisma schema and migration, customer and subscription routes/controllers/services, registration, theme toggle, hydrated auth store and corresponding client pages/dependencies.
- Retained main server TypeScript Node16 config and portable Next.js config (avoids deployment's machine-specific dev origin).
- Replaced obsolete main dashboard, duplicate Axios client and incompatible old client types with deployment's corresponding application baseline (old files remain recoverable in main).
- Preserved approved technology standards, module flows, historic status and team documentation in docs/. Old AI orchestration configs, relay scripts/logs, obsolete hash helper and diagnostic report are excluded from the current branch; original branches retain them.
- Removed tracked dependency trees and environment files from this branch; added safe examples and root ignore rules.
- Fixed critical privilege escalation in recovered public registration: only CUSTOMER allowed; service assigns CUSTOMER itself and web signup no longer offers privileged roles. Staff creation remains admin-managed. This enforces the already documented public-registration restriction and does not implement the planned email flow.

## Approved direction

Target: React/Vite admin, React Native/Expo customer and driver, Express/TypeScript, Sequelize/MySQL, Turborepo and shared Zod schemas, feature-based folders and UI redesign. Do not add business features until stabilization. No schema migration executed and no production deployment modified.

## Verification and unresolved issues

Static review: the deployment branch has the MySQL migration, route mounts for auth/admin/users/deliveries/customer/subscriptions, and package manifests/lockfiles. The existing cron module is a stub. The legacy phone-based authentication and persistent browser tokens are not the approved end state. Driver dashboard calls a nonexistent mark-delivered endpoint; the real handover requires tiffin IDs and coordinates, so do not bypass that validation. Existing subscription logic rejects overlaps, contrary to finalized independent-subscription flow; resolve against approved requirements during implementation. Check first-subscription-only assumptions, admin RBAC bypass, CORS, API authorization and session revocation in stabilization. Audit current dependencies before production use. Historical module percentages are not verified progress.

Build, lint, Prisma generation, migration and runtime tests: NOT RUN. Local GitHub DNS/network access failed; connector access permits repository edits but does not execute the application. No tests or CI results are asserted.

## Verification checklist before migration

1. Fresh clone refactor; check no tracked .env or node_modules; npm ci independently in client and server.
2. Generate Prisma client and validate schema using disposable local MySQL; build server and client, run frontend lint; record all failures.
3. Apply existing migration only to disposable test database; test /health and /api/v1.
4. Verify customer registration, rejection of ADMIN/DELIVERY_BOY self-signup, login/refresh/logout, customer dashboard, subscription and delivery reads, admin and driver permissions.
5. Verify financial and delivery state transitions against finalized module flows before changing ORM. Add automated tests.
6. Obtain credential rotation confirmation; preserve existing branches; do not deploy transitional baseline.

Phase 02: introduce Turborepo/workspaces and feature-based directories without changing business behavior; move legacy client/server in a controlled manner. Subsequent phases migrate ORM and clients and redesign UI.
