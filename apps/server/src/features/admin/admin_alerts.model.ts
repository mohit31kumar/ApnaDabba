import { DataTypes, Model, Sequelize } from 'sequelize';

export class AdminAlerts extends Model {
  declare id: string;
  declare alert_type: string;
  declare subscription_id: string | null;
  declare message: string;
  declare is_resolved: boolean;
  declare resolved_by: string | null;
  declare created_at: Date | null;
  declare resolved_at: Date | null;
}

export function initAdminAlerts(sequelize: Sequelize): void {
  AdminAlerts.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    alert_type: { type: DataTypes.STRING(50), allowNull: false },
    subscription_id: { type: DataTypes.STRING(191), allowNull: true },
    message: { type: DataTypes.STRING(191), allowNull: false },
    is_resolved: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    resolved_by: { type: DataTypes.STRING(191), allowNull: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    resolved_at: { type: DataTypes.DATE(3), allowNull: true },
  }, { sequelize, tableName: 'admin_alerts', modelName: 'admin_alerts', timestamps: false, indexes: [] });
}
