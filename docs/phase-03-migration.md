# Phase 03 migration progress

- Sequelize 6, mysql2 and Umzug initialized for a disposable MySQL database.
- All 22 feature-owned Sequelize models and relations registered centrally.
- CI migration, schema parity and workspace checks passed at commit b85a8fd.
- Added users, audit and refresh-token repositories. User management service uses Sequelize transactions and audit writes; auth refresh-token service is **not** cut over yet.
- All other legacy services continue using Prisma. Do not remove Prisma until every service is migrated and integration tests pass.
- Production Render/Vercel deployment branches must remain on main until approved release.
- Never run sync({force:true}), sync({alter:true}) or the fresh initial migration against a populated database.
