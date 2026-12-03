import { Sequelize } from 'sequelize';
import { env } from '../../config/env';

export const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: 'mysql',
  logging: false,
  // Only the disposable loopback CI database may retrieve its RSA key.
  ...(process.env.CI === 'true' && new URL(env.DATABASE_URL).hostname === '127.0.0.1'
    ? { dialectOptions: { allowPublicKeyRetrieval: true } }
    : {}),
  timezone: '+00:00',
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { timestamps: false, freezeTableName: true },
});
