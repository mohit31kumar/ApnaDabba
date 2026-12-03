import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const deliveryRepository = {
  subscriptions: database.subscriptions,
  users: database.users,
  deliveries: database.deliveries,
  route_logs: database.route_logs,
  tiffin_tracker: database.tiffin_tracker,
  subscription_wallets: database.subscription_wallets,
  tiffin_boxes: database.tiffin_boxes,
  tiffin_events: database.tiffin_events,
  wallet_transactions: database.wallet_transactions,
  transaction: database.transaction,
};
