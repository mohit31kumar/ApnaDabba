import { DataTypes, Model, Sequelize } from 'sequelize';

export class AddonOrders extends Model {
  declare id: string;
  declare delivery_id: string;
  declare total_amount: string;
  declare payment_mode: string;
  declare payment_status: string;
  declare created_at: Date | null;
}

export function initAddonOrders(sequelize: Sequelize): void {
  AddonOrders.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    delivery_id: { type: DataTypes.STRING(191), allowNull: false },
    total_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    payment_mode: { type: DataTypes.STRING(20), allowNull: false },
    payment_status: { type: DataTypes.STRING(20), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'addon_orders', modelName: 'addon_orders', timestamps: false, indexes: [] });
}
