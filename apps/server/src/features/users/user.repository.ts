import { Transaction } from 'sequelize';
import { initializeModels, Users } from '../../infrastructure/database/models';

const userFields = ['id', 'phone', 'role', 'first_name', 'last_name', 'is_active', 'created_at'] as const;
export const userRepository = {
  async findById(id: string) {
    initializeModels();
    const row = await Users.findByPk(id, { attributes: [...userFields] });
    return row?.get({ plain: true }) ?? null;
  },
  async findByPhone(phone: string, transaction?: Transaction) {
    initializeModels();
    return Users.findOne({ where: { phone }, transaction });
  },
  async list(page: number, limit: number, role?: string) {
    initializeModels();
    const { rows, count } = await Users.findAndCountAll({
      where: role ? { role } : {},
      attributes: [...userFields],
      offset: (page - 1) * limit,
      limit,
      order: [['created_at', 'DESC']],
    });
    return { users: rows.map(row => row.get({ plain: true })), total: count, page, limit };
  },
  async create(values: { phone: string; role: string; first_name?: string; last_name?: string; password_hash: string; is_temp_password: boolean; is_active: boolean }, transaction: Transaction) {
    initializeModels();
    return Users.create(values, { transaction });
  },
  async updateStatus(id: string, is_active: boolean, transaction: Transaction) {
    initializeModels();
    const user = await Users.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) throw new Error('USER_NOT_FOUND');
    user.is_active = is_active;
    await user.save({ transaction });
    return { id: user.id, phone: user.phone, is_active: user.is_active };
  },
};
