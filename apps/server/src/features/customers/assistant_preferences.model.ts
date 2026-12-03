import { DataTypes, Model, Sequelize } from 'sequelize';

export class AssistantPreferences extends Model {
  declare id: string;
  declare user_id: string;
  declare preferences_json: unknown;
  declare updated_at: Date | null;
}

export function initAssistantPreferences(sequelize: Sequelize): void {
  AssistantPreferences.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(191), allowNull: false },
    preferences_json: { type: DataTypes.JSON, allowNull: false, defaultValue: {} },
    updated_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'assistant_preferences', modelName: 'assistant_preferences', timestamps: false, indexes: [{"name":"assistant_preferences_user_id_key","unique":true,"fields":["user_id"]}] });
}
