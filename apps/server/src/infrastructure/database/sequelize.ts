import { Sequelize } from 'sequelize';
import { env } from '../../config/env';

export const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: 'mysql',
  logging: false,
  timezone: '+00:00',
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { timestamps: false, freezeTableName: true },
});
