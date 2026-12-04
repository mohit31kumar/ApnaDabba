import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const subscriptionRepository = {
  subscriptions: database.subscriptions,
  users: database.users,
  plan_configs: database.plan_configs,
  audit_logs: database.audit_logs,
  delivery_addresses: database.delivery_addresses,
  subscription_wallets: database.subscription_wallets,
  tiffin_tracker: database.tiffin_tracker,
  transaction: database.transaction,
};
