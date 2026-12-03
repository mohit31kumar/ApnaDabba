import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const authRepository = {
  users: database.users,
  refresh_tokens: database.refresh_tokens,
  transaction: database.transaction,
};
