import { Umzug, SequelizeStorage } from 'umzug';
import { sequelize } from './sequelize';
import * as initial from './migrations/0001-initial';
export const migrator = new Umzug({ migrations: [{ name: '0001-initial', up: initial.up, down: initial.down }], context: sequelize, storage: new SequelizeStorage({ sequelize }), logger: console });
if (require.main === module) {
  migrator.up().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
}
