import { DataTypes, Model, Sequelize } from 'sequelize';

export class SystemConfigs extends Model {
  declare config_key: string;
  declare config_value: unknown;
  declare description: string | null;
  declare updated_at: Date | null;
}

export function initSystemConfigs(sequelize: Sequelize): void {
  SystemConfigs.init({
    config_key: { type: DataTypes.STRING(100), allowNull: false, primaryKey: true },
    config_value: { type: DataTypes.JSON, allowNull: false },
    description: { type: DataTypes.STRING(191), allowNull: true },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'system_configs', modelName: 'system_configs', timestamps: false, indexes: [] });
}
