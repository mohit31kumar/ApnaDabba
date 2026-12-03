# ApnaDabba

Feature-based npm Workspaces/Turborepo monorepo for tiffin delivery. Transitional branch: refactor.

## Setup

Node.js 22 and npm 10.9.2. Copy apps/server/.env.example to apps/server/.env and apps/legacy-web/.env.example to apps/legacy-web/.env.local. Use a disposable local MySQL database, never production credentials.

```sh
npm install
npm run build
npm run typecheck
npm run lint
npm run dev
```

The first install must generate the root package-lock.json; commit it before using npm ci. Prisma generation runs as part of the server build/typecheck. Apply migrations only to a disposable local database using `npm exec --workspace=@apnadabba/server -- prisma migrate deploy`. Health: http://localhost:5000/health; legacy web: http://localhost:3000.

Run a single application: `npm run dev -- --filter=@apnadabba/server` or `npm run dev -- --filter=@apnadabba/legacy-web`. Test command is reserved for real test suites; none yet. Lint currently covers legacy web; backend lint rules will be introduced during stabilization.

## Documentation

- [Phase 02 architecture and verification](docs/phase-02-architecture.md)
- [Target technology stack](docs/TECHSTACK.md)
- [Business flows](docs/module-flows.md)
- [Phase 01 baseline](docs/phase-01-baseline.md)
- [Security remediation](docs/security-remediation.md)
