import { DataTypes, Model, Sequelize } from 'sequelize';

export class AuditLogs extends Model {
  declare id: string;
  declare entity_name: string;
  declare entity_id: string;
  declare action: string;
  declare previous_state: unknown | null;
  declare new_state: unknown;
  declare performed_by: string | null;
  declare ip_address: string | null;
  declare created_at: Date | null;
}

export function initAuditLogs(sequelize: Sequelize): void {
  AuditLogs.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    entity_name: { type: DataTypes.STRING(100), allowNull: false },
    entity_id: { type: DataTypes.STRING(191), allowNull: false },
    action: { type: DataTypes.STRING(50), allowNull: false },
    previous_state: { type: DataTypes.JSON, allowNull: true },
    new_state: { type: DataTypes.JSON, allowNull: false },
    performed_by: { type: DataTypes.STRING(191), allowNull: true },
    ip_address: { type: DataTypes.STRING(45), allowNull: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'audit_logs', modelName: 'audit_logs', timestamps: false, indexes: [] });
}
