import { DataTypes, Model, Sequelize } from 'sequelize';

export class TiffinBoxes extends Model {
  declare id: string;
  declare qr_code: string;
  declare status: string;
  declare created_at: Date | null;
}

export function initTiffinBoxes(sequelize: Sequelize): void {
  TiffinBoxes.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    qr_code: { type: DataTypes.STRING(100), allowNull: false },
    status: { type: DataTypes.STRING(50), allowNull: false },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'tiffin_boxes', modelName: 'tiffin_boxes', timestamps: false, indexes: [{"name":"tiffin_boxes_qr_code_key","unique":true,"fields":["qr_code"]}] });
}
