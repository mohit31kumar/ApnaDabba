import { DataTypes, Model, Sequelize } from 'sequelize';

export class Users extends Model {
  declare id: string;
  declare phone: string;
  declare role: string;
  declare first_name: string | null;
  declare last_name: string | null;
  declare is_active: boolean;
  declare created_at: Date | null;
  declare updated_at: Date | null;
  declare password_hash: string | null;
  declare is_temp_password: boolean;
}

export function initUsers(sequelize: Sequelize): void {
  Users.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    phone: { type: DataTypes.STRING(20), allowNull: false },
    role: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CUSTOMER' },
    first_name: { type: DataTypes.STRING(100), allowNull: true },
    last_name: { type: DataTypes.STRING(100), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
    password_hash: { type: DataTypes.STRING(191), allowNull: true },
    is_temp_password: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, { sequelize, tableName: 'users', modelName: 'users', timestamps: false, indexes: [{"name":"users_phone_key","unique":true,"fields":["phone"]},{"name":"idx_users_phone","unique":false,"fields":["phone"]}] });
}
