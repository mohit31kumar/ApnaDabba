import { Transaction } from 'sequelize';
import { AuditLogs, initializeModels } from '../../infrastructure/database/models';

export const auditRepository = {
  async create(values: { entity_name: string; entity_id: string; action: string; new_state: object; performed_by: string }, transaction: Transaction) {
    initializeModels();
    return AuditLogs.create(values, { transaction });
  },
};
