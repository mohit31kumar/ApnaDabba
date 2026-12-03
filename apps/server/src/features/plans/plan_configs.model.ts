import { DataTypes, Model, Sequelize } from 'sequelize';

export class PlanConfigs extends Model {
  declare id: string;
  declare plan_code: string;
  declare name: string;
  declare description: string | null;
  declare price_per_meal: string;
  declare security_deposit: string;
  declare skip_limit: number;
  declare buffer_days: number;
  declare is_active: boolean;
  declare created_at: Date | null;
}

export function initPlanConfigs(sequelize: Sequelize): void {
  PlanConfigs.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    plan_code: { type: DataTypes.STRING(50), allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.STRING(191), allowNull: true },
    price_per_meal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    security_deposit: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    skip_limit: { type: DataTypes.INTEGER, allowNull: false },
    buffer_days: { type: DataTypes.INTEGER, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'plan_configs', modelName: 'plan_configs', timestamps: false, indexes: [{"name":"plan_configs_plan_code_key","unique":true,"fields":["plan_code"]}] });
}
