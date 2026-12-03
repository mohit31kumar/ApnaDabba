import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const bufferRepository = {
  subscriptions: database.subscriptions,
  audit_logs: database.audit_logs,
  deliveries: database.deliveries,
  transaction: database.transaction,
};
