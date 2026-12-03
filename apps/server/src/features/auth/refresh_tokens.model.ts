import { DataTypes, Model, Sequelize } from 'sequelize';

export class RefreshTokens extends Model {
  declare id: string;
  declare user_id: string;
  declare token_hash: string;
  declare expires_at: Date;
  declare revoked: boolean;
  declare created_at: Date | null;
}

export function initRefreshTokens(sequelize: Sequelize): void {
  RefreshTokens.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(191), allowNull: false },
    token_hash: { type: DataTypes.STRING(255), allowNull: false },
    expires_at: { type: DataTypes.DATE(3), allowNull: false },
    revoked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'refresh_tokens', modelName: 'refresh_tokens', timestamps: false, indexes: [{"name":"refresh_tokens_token_hash_key","unique":true,"fields":["token_hash"]}] });
}
