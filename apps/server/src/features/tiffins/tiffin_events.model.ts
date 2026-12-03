import { DataTypes, Model, Sequelize } from 'sequelize';

export class TiffinEvents extends Model {
  declare id: string;
  declare tiffin_box_id: string;
  declare delivery_id: string;
  declare action: string;
  declare performed_by: string | null;
  declare created_at: Date | null;
}

export function initTiffinEvents(sequelize: Sequelize): void {
  TiffinEvents.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    tiffin_box_id: { type: DataTypes.STRING(191), allowNull: false },
    delivery_id: { type: DataTypes.STRING(191), allowNull: false },
    action: { type: DataTypes.STRING(50), allowNull: false },
    performed_by: { type: DataTypes.STRING(191), allowNull: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'tiffin_events', modelName: 'tiffin_events', timestamps: false, indexes: [] });
}
