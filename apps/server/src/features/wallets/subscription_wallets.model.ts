import { DataTypes, Model, Sequelize } from 'sequelize';

export class SubscriptionWallets extends Model {
  declare id: string;
  declare subscription_id: string;
  declare balance: string;
  declare security_deposit_held: string;
  declare updated_at: Date | null;
}

export function initSubscriptionWallets(sequelize: Sequelize): void {
  SubscriptionWallets.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    subscription_id: { type: DataTypes.STRING(191), allowNull: false },
    balance: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.00 },
    security_deposit_held: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0.00 },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'subscription_wallets', modelName: 'subscription_wallets', timestamps: false, indexes: [{"name":"subscription_wallets_subscription_id_key","unique":true,"fields":["subscription_id"]},{"name":"idx_subscription_wallets_subscription_id","unique":false,"fields":["subscription_id"]}] });
}
