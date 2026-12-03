import { DataTypes, Model, Sequelize } from 'sequelize';

export class GuestMealOrders extends Model {
  declare id: string;
  declare delivery_id: string;
  declare quantity: number;
  declare total_amount: string;
  declare payment_mode: string;
  declare payment_status: string;
  declare created_at: Date | null;
}

export function initGuestMealOrders(sequelize: Sequelize): void {
  GuestMealOrders.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    delivery_id: { type: DataTypes.STRING(191), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    total_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    payment_mode: { type: DataTypes.STRING(20), allowNull: false },
    payment_status: { type: DataTypes.STRING(20), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'guest_meal_orders', modelName: 'guest_meal_orders', timestamps: false, indexes: [] });
}
