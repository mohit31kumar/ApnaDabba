import { DataTypes, Model, Sequelize } from 'sequelize';

export class AddonOrderItems extends Model {
  declare id: string;
  declare addon_order_id: string;
  declare addon_catalog_id: string;
  declare quantity: number;
  declare unit_price: string;
  declare created_at: Date | null;
}

export function initAddonOrderItems(sequelize: Sequelize): void {
  AddonOrderItems.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    addon_order_id: { type: DataTypes.STRING(191), allowNull: false },
    addon_catalog_id: { type: DataTypes.STRING(191), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    unit_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'addon_order_items', modelName: 'addon_order_items', timestamps: false, indexes: [] });
}
