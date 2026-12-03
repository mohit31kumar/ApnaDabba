import { DataTypes, Model, Sequelize } from 'sequelize';

export class AddonCatalog extends Model {
  declare id: string;
  declare name: string;
  declare price: string;
  declare is_available: boolean;
  declare created_at: Date | null;
}

export function initAddonCatalog(sequelize: Sequelize): void {
  AddonCatalog.init({
    id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(100), allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    is_available: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_at: { type: DataTypes.DATE(3), allowNull: true, defaultValue: DataTypes.NOW },
  }, { sequelize, tableName: 'addon_catalog', modelName: 'addon_catalog', timestamps: false, indexes: [] });
}
