import { DataTypes, Model, Sequelize } from 'sequelize';

export class Subscriptions extends Model {
  declare id: string;
  declare user_id: string;
  declare plan_config_id: string;
  declare delivery_address_id: string;
  declare status: string;
  declare start_date: string;
  declare end_date: string;
  declare skip_balance: number;
  declare skipped_meal_pool: number;
  declare buffer_start_date: string | null;
  declare buffer_expiry_date: string | null;
  declare buffer_meals_remaining: number;
  declare price_per_meal_snapshot: string;
  declare total_price_snapshot: string;
  declare security_deposit_snapshot: string;
  declare skip_limit_snapshot: number;
  declare buffer_days_snapshot: number;
  declare plan_code_snapshot: string;
  declare created_at: Date | null;
  declare updated_at: Date | null;
}

export function initSubscriptions(sequelize: Sequelize): void {
  Subscriptions.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(191), allowNull: false },
    plan_config_id: { type: DataTypes.STRING(191), allowNull: false },
    delivery_address_id: { type: DataTypes.STRING(191), allowNull: false },
    status: { type: DataTypes.STRING(50), allowNull: false },
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY, allowNull: false },
    skip_balance: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    skipped_meal_pool: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    buffer_start_date: { type: DataTypes.DATEONLY, allowNull: true },
    buffer_expiry_date: { type: DataTypes.DATEONLY, allowNull: true },
    buffer_meals_remaining: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    price_per_meal_snapshot: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    total_price_snapshot: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    security_deposit_snapshot: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    skip_limit_snapshot: { type: DataTypes.INTEGER, allowNull: false },
    buffer_days_snapshot: { type: DataTypes.INTEGER, allowNull: false },
    plan_code_snapshot: { type: DataTypes.STRING(50), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'subscriptions', modelName: 'subscriptions', timestamps: false, indexes: [{"name":"idx_subscription_user_status","unique":false,"fields":["user_id","status"]},{"name":"idx_subscriptions_user","unique":false,"fields":["user_id"]}] });
}
