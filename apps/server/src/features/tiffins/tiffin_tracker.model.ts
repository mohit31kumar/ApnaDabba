import { DataTypes, Model, Sequelize } from 'sequelize';

export class TiffinTracker extends Model {
  declare id: string;
  declare subscription_id: string;
  declare tiffins_due: number;
  declare security_deducted: boolean;
  declare updated_at: Date | null;
}

export function initTiffinTracker(sequelize: Sequelize): void {
  TiffinTracker.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    subscription_id: { type: DataTypes.STRING(191), allowNull: false },
    tiffins_due: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    security_deducted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'tiffin_tracker', modelName: 'tiffin_tracker', timestamps: false, indexes: [{"name":"tiffin_tracker_subscription_id_key","unique":true,"fields":["subscription_id"]},{"name":"idx_tiffin_tracker_subscription_id","unique":false,"fields":["subscription_id"]}] });
}
