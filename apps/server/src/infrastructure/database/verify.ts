import assert from 'node:assert/strict';
import { sequelize } from './sequelize';
import { initializeModels } from './models';
import { migrator } from './migrator';
async function verify() {
  initializeModels();
  await sequelize.authenticate();
  const models = Object.values(sequelize.models).filter(model => model.getTableName() !== 'SequelizeMeta');
  assert.equal(models.length, 22);
  assert.equal((await migrator.pending()).length, 0);
  for (const model of models) {
    const columns = await sequelize.getQueryInterface().describeTable(model.getTableName() as string);
    assert.deepEqual(Object.keys(columns).sort(), Object.keys(model.getAttributes()).sort());
    await model.findOne();
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
