import { DataTypes, Model, Sequelize } from 'sequelize';

export class Deliveries extends Model {
  declare id: string;
  declare subscription_id: string;
  declare tiffin_box_id: string | null;
  declare delivery_date: string;
  declare slot: string;
  declare status: string;
  declare cutoff_time: Date;
  declare delivered_at: Date | null;
  declare location_locked: boolean;
  declare location_locked_at: Date | null;
  declare is_buffer_meal: boolean;
  declare buffer_expiry_at: Date | null;
  declare is_special_meal: boolean;
  declare delivery_notes: string | null;
  declare created_at: Date | null;
  declare updated_at: Date | null;
  declare driver_id: string | null;
}

export function initDeliveries(sequelize: Sequelize): void {
  Deliveries.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    subscription_id: { type: DataTypes.STRING(191), allowNull: false },
    tiffin_box_id: { type: DataTypes.STRING(191), allowNull: true },
    delivery_date: { type: DataTypes.DATEONLY, allowNull: false },
    slot: { type: DataTypes.STRING(20), allowNull: false },
    status: { type: DataTypes.STRING(50), allowNull: false },
    cutoff_time: { type: DataTypes.DATE(3), allowNull: false },
    delivered_at: { type: DataTypes.DATE(3), allowNull: true },
    location_locked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    location_locked_at: { type: DataTypes.DATE(3), allowNull: true },
    is_buffer_meal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    buffer_expiry_at: { type: DataTypes.DATE(3), allowNull: true },
    is_special_meal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    delivery_notes: { type: DataTypes.STRING(191), allowNull: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    driver_id: { type: DataTypes.STRING(191), allowNull: true },
  }, { sequelize, tableName: 'deliveries', modelName: 'deliveries', timestamps: false, indexes: [{"name":"idx_deliveries_date_status","unique":false,"fields":["delivery_date","status"]},{"name":"idx_deliveries_subscription_id","unique":false,"fields":["subscription_id"]},{"name":"idx_delivery_subscription_date","unique":false,"fields":["subscription_id","delivery_date"]},{"name":"deliveries_subscription_id_delivery_date_slot_key","unique":true,"fields":["subscription_id","delivery_date","slot"]}] });
}
