# ApnaDabba

Subscription-based tiffin delivery and management platform for customers, delivery partners and administrators.

## Current status

The `refactor` branch is a transitional baseline, not a production release. Phase 01 recovers the existing MySQL implementation and cleans the tracked repository. The legacy Next.js client and Express/Prisma server remain temporarily in `client/` and `server/`. The approved target is a feature-based Turborepo with React/Vite admin, Expo customer and driver apps, Express/TypeScript, Sequelize/MySQL and shared Zod schemas. Framework and ORM migrations are deferred.

## Documentation

- [Approved target stack](docs/TECHSTACK.md)
- [Finalized business flows](docs/module-flows.md)
- [Historical module checklist](docs/status.txt)
- [Engineering standards](docs/standards.txt)
- [Phase 01 reconciliation and verification](docs/phase-01-baseline.md)
- [Credential rotation checklist](docs/security-remediation.md)

## Local baseline verification

Use Node.js 22 LTS and npm, with a disposable MySQL/MariaDB database. Copy the example environment files to `server/.env` and `client/.env.local`, and replace placeholders locally. Do not use production credentials.

```sh
cd server
npm ci
npm run prisma:generate
npm run build
# Only after confirming DATABASE_URL points to a disposable local database:
npx prisma migrate deploy
npm run dev
```

In another terminal:

```sh
cd client
npm ci
npm run build
npm run dev
```

Check `http://localhost:5000/health` and the web client at `http://localhost:3000`. See the baseline report for known blockers. Builds and runtime checks have not been executed in this refactoring session.
