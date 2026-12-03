import { DataTypes, Model, Sequelize } from 'sequelize';

export class NotificationLogs extends Model {
  declare id: string;
  declare user_id: string;
  declare channel: string;
  declare title: string | null;
  declare body: string;
  declare status: string;
  declare created_at: Date | null;
}

export function initNotificationLogs(sequelize: Sequelize): void {
  NotificationLogs.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(191), allowNull: false },
    channel: { type: DataTypes.STRING(20), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: true },
    body: { type: DataTypes.STRING(191), allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'notification_logs', modelName: 'notification_logs', timestamps: false, indexes: [] });
}
