import { DataTypes, Model, Sequelize } from 'sequelize';

export class WalletTransactions extends Model {
  declare id: string;
  declare subscription_wallet_id: string;
  declare amount: string;
  declare transaction_type: string;
  declare transaction_category: string;
  declare reference_id: string | null;
  declare description: string;
  declare created_at: Date | null;
}

export function initWalletTransactions(sequelize: Sequelize): void {
  WalletTransactions.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    subscription_wallet_id: { type: DataTypes.STRING(191), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    transaction_type: { type: DataTypes.STRING(10), allowNull: false },
    transaction_category: { type: DataTypes.STRING(50), allowNull: false },
    reference_id: { type: DataTypes.STRING(191), allowNull: true },
    description: { type: DataTypes.STRING(191), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'wallet_transactions', modelName: 'wallet_transactions', timestamps: false, indexes: [{"name":"idx_wallet_transaction_created","unique":false,"fields":["subscription_wallet_id","created_at"]},{"name":"idx_wallet_transactions_wallet_id","unique":false,"fields":["subscription_wallet_id"]}] });
}
