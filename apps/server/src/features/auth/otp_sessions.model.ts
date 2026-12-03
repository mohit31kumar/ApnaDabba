import { DataTypes, Model, Sequelize } from 'sequelize';

export class OtpSessions extends Model {
  declare id: string;
  declare phone: string;
  declare otp_hash: string;
  declare expires_at: Date;
  declare is_used: boolean;
  declare created_at: Date | null;
}

export function initOtpSessions(sequelize: Sequelize): void {
  OtpSessions.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    phone: { type: DataTypes.STRING(20), allowNull: false },
    otp_hash: { type: DataTypes.STRING(255), allowNull: false },
    expires_at: { type: DataTypes.DATE(3), allowNull: false },
    is_used: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'otp_sessions', modelName: 'otp_sessions', timestamps: false, indexes: [] });
}
