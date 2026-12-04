# Phase 05 — Admin dashboard extraction (React + Vite)

## Baseline
- `apps/legacy-web` is Next.js 16 / React 19 and contains admin, customer and driver routes.
- Current admin route `/admin` delegates to `features/admin/views/AdminDashboard.tsx` (placeholder counters). `AdminLayout` and `ProtectedRoute` rely on shared Zustand auth and `next/navigation`.
- Legacy `lib/api.ts` and auth store persist access/refresh tokens in localStorage. **Do not copy this mechanism into the new app**. Official `docs/TECHSTACK.md` requires HttpOnly cookies for web.
- Backend auth API currently rotates refresh tokens from JSON request bodies; cookie-backed web sessions need explicit backend contract and CORS/CSRF review before cutover.
- The production app is not approved for replacement; `main` and live deployment stay unchanged.

## Target
- `apps/admin`: React 19 + Vite + TypeScript + Tailwind CSS 4, React Router, Zustand, TanStack Query, React Hook Form, Zod, Recharts, TanStack Table as features require.
- Admin-only routes, explicit role enforcement at both frontend guard and backend API.
- Feature-first structure: `src/features/{auth,dashboard,users,subscriptions,deliveries,plans}/`, `src/shared/{components,layouts,lib}/`, `src/app/{router,providers}/`.
- Shared validation/contracts are imported from `packages/shared`; no duplicate schemas.
- Legacy Next app remains isolated until equivalent functionality and tests pass.

## Execution gates
1. **05.1** Add independent Vite admin workspace, routing, providers, CSS and environment validation. Retain existing Next build and ensure npm workspace CI stays green.
2. **05.2** Define web session contract: HttpOnly, Secure (production), SameSite-scoped cookies; add CSRF mitigation and trusted origins; rotate and revoke on server. Ensure neither access nor refresh tokens are written to localStorage/sessionStorage.
3. **05.3** Implement admin login/logout/session restore, protected routes, unauthorized recovery, and accessible loading/error states; test signed-out, expired, revoked, and wrong-role sessions.
4. **05.4** Migrate admin dashboard using live authorized API responses, not placeholder numbers; ensure loading/empty/error states and time-zone-correct data.
5. **05.5** Build admin feature pages and server-driven list/filter/detail interactions for currently available API endpoints, maintaining backend authorization.
6. **05.6** Add React Testing Library + Vitest, route/auth API mocks, and Playwright browser smoke coverage. Verify responsive and keyboard navigation.
7. **05.7** Verify build/typecheck/lint, security and server tests on GitHub Actions. Update preview deployment independently; cutover requires explicit approval and rollback path.

## Acceptance
- No Next.js dependencies imported by `apps/admin`.
- Existing customer/driver legacy routes function as before.
- No browser-persisted bearer/refresh tokens in the new admin app.
- Admin access is rejected server-side for customers/drivers; session rotation and logout verified.
- Admin information is API-backed with consistent loading, failure, and permission states.
- npm lockfile reproducible; all CI checks green; production untouched.

## Risks / decisions to settle during implementation
- Cookie scope/CORS depends on exact frontend and backend origins; never assume deployment domains.
- Existing backend authentication expects refresh tokens in JSON; new browser contract must coexist with mobile clients.
- Decide which existing admin pages are feature parity before disabling `apps/legacy-web`; no blanket deletion.
