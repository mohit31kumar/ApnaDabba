import { DataTypes, Model, Sequelize } from 'sequelize';

export class RouteLogs extends Model {
  declare id: string;
  declare delivery_boy_id: string;
  declare delivery_id: string;
  declare lat: string;
  declare lng: string;
  declare event: string;
  declare created_at: Date | null;
}

export function initRouteLogs(sequelize: Sequelize): void {
  RouteLogs.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    delivery_boy_id: { type: DataTypes.STRING(191), allowNull: false },
    delivery_id: { type: DataTypes.STRING(191), allowNull: false },
    lat: { type: DataTypes.DECIMAL(10, 8), allowNull: false },
    lng: { type: DataTypes.DECIMAL(11, 8), allowNull: false },
    event: { type: DataTypes.STRING(50), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'route_logs', modelName: 'route_logs', timestamps: false, indexes: [] });
}
