import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const adminRepository = {
  users: database.users,
  subscriptions: database.subscriptions,
  audit_logs: database.audit_logs,
  transaction: database.transaction,
  deliveries: database.deliveries,
  wallet_transactions: database.wallet_transactions,
  subscription_wallets: database.subscription_wallets,
  tiffin_tracker: database.tiffin_tracker,
};
