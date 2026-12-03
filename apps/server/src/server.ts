import app from './app';
import { env } from './config/env';
import { logger } from './shared/utils/logger';
import initializeCronJobs from './jobs';
import { initializeModels } from './infrastructure/database/models';
import { sequelize } from './infrastructure/database/sequelize';
import type { Server } from 'node:http';

let server: Server | undefined;
async function start(): Promise<void> {
  initializeModels();
  await sequelize.authenticate();
  server = app.listen(env.PORT, () => logger.info('API listening on port ' + env.PORT));
  initializeCronJobs();
}
let closing = false;
async function stop(): Promise<void> {
  if (closing) return;
  closing = true;
  await new Promise<void>(resolve => server ? server.close(() => resolve()) : resolve());
  await sequelize.close();
}
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => { void stop().then(() => { process.exitCode = 0; }).catch(error => {
    logger.error('Graceful shutdown failed', error);
    process.exitCode = 1;
  }); });
}
void start().catch(error => {
  logger.error('API failed to start', error);
  process.exitCode = 1;
  void sequelize.close();
});
