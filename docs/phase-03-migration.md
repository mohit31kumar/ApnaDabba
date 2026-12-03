# Phase 03 migration

Sequelize 6, mysql2 and Umzug introduced alongside Prisma. Initial migration reuses existing MySQL DDL to preserve physical schema; all 22 feature-owned models registered centrally. Fresh database only. CI validates migration and model column parity. Runtime services still use Prisma until repository migration is complete. MySQL DDL is not transactional; on partial failure use a new disposable database, never drop live tables. No automatic sync or destructive rollback.
