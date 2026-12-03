import { database } from '../../infrastructure/database/repositories';

/** Feature-owned data access, backed by Sequelize. */
export const customerRepository = {
  subscriptions: database.subscriptions,
  deliveries: database.deliveries,
};
