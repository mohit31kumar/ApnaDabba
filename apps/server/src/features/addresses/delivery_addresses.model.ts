import { DataTypes, Model, Sequelize } from 'sequelize';

export class DeliveryAddresses extends Model {
  declare id: string;
  declare user_id: string;
  declare address_line_1: string;
  declare address_line_2: string | null;
  declare landmark: string | null;
  declare city: string;
  declare pincode: string;
  declare lat: string | null;
  declare lng: string | null;
  declare is_active: boolean;
  declare created_at: Date | null;
}

export function initDeliveryAddresses(sequelize: Sequelize): void {
  DeliveryAddresses.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(191), allowNull: false },
    address_line_1: { type: DataTypes.STRING(191), allowNull: false },
    address_line_2: { type: DataTypes.STRING(191), allowNull: true },
    landmark: { type: DataTypes.STRING(255), allowNull: true },
    city: { type: DataTypes.STRING(100), allowNull: false },
    pincode: { type: DataTypes.STRING(20), allowNull: false },
    lat: { type: DataTypes.DECIMAL(10, 8), allowNull: true },
    lng: { type: DataTypes.DECIMAL(11, 8), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'delivery_addresses', modelName: 'delivery_addresses', timestamps: false, indexes: [] });
}
