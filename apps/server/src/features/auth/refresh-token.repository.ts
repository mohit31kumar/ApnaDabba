import { Transaction } from 'sequelize';
import { RefreshTokens, initializeModels } from '../../infrastructure/database/models';

export const refreshTokenRepository = {
  async findByHash(token_hash: string, transaction?: Transaction) {
    initializeModels();
    return RefreshTokens.findOne({ where: { token_hash }, transaction });
  },
  async create(values: { user_id: string; token_hash: string; expires_at: Date; revoked: boolean }, transaction?: Transaction) {
    initializeModels();
    return RefreshTokens.create(values, { transaction });
  },
  async revokeIfActive(id: string, transaction: Transaction): Promise<boolean> {
    initializeModels();
    const [count] = await RefreshTokens.update({ revoked: true }, { where: { id, revoked: false }, transaction });
    return count > 0;
  },
  async revokeAll(user_id: string, transaction?: Transaction) {
    initializeModels();
    return RefreshTokens.update({ revoked: true }, { where: { user_id, revoked: false }, transaction });
  },
};
