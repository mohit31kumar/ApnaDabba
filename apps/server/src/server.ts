import app from './app';
import { env } from './config/env';
import { logger } from './shared/utils/logger';
import initializeCronJobs from './jobs/index';
import { initializeModels } from './infrastructure/database/models';
import { sequelize } from './infrastructure/database/sequelize';

async function startServer(): Promise<void> {
  try {
    initializeModels();
    await sequelize.authenticate();
    initializeCronJobs();

    app.listen(env.PORT, () => {
      logger.info(`Server running on http://localhost:${env.PORT}`);
      logger.info(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exitCode = 1;
    await sequelize.close();
  }
}

void startServer();
