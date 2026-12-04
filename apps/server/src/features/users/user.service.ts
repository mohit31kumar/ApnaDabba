import bcrypt from 'bcryptjs';
import { sequelize } from '../../infrastructure/database/sequelize';
import { auditRepository } from '../admin/audit.repository';
import { userRepository } from './user.repository';
import { refreshTokenRepository } from '../auth/refresh-token.repository';
import { UniqueConstraintError } from 'sequelize';

interface AdminUserInput {
  phone: string;
  role: string;
  password: string;
  first_name?: string;
  last_name?: string;
}

export const userService = {
  getProfile: async (userId: string) => {
    const user = await userRepository.findById(userId);
    if (!user) throw new Error('USER_NOT_FOUND');
    return user;
  },

  getAllUsers: (page = 1, limit = 10, role?: string) =>
    userRepository.list(page, limit, role),

  createAdminUser: async (params: AdminUserInput, adminId: string) => {
    const { phone, role, password, first_name, last_name } = params;
    if (await userRepository.findByPhone(phone)) throw new Error('PHONE_ALREADY_EXISTS');
    const password_hash = await bcrypt.hash(password, 10);
    try {
    return await sequelize.transaction(async transaction => {
      const user = await userRepository.create({
        phone, role, first_name, last_name, password_hash, is_temp_password: true, is_active: true,
      }, transaction);
      await auditRepository.create({
        entity_name: 'users', entity_id: user.id, action: 'ADMIN_CREATED_USER',
        new_state: { phone: user.phone, role: user.role }, performed_by: adminId,
      }, transaction);
      return {
        id: user.id, phone: user.phone, role: user.role, first_name: user.first_name,
        last_name: user.last_name, is_temp_password: user.is_temp_password, created_at: user.created_at,
      };
    });
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw new Error('PHONE_ALREADY_EXISTS');
      throw error;
    }
  },

  updateUserStatus: async (targetUserId: string, isActive: boolean, adminId: string) =>
    sequelize.transaction(async transaction => {
      const updated = await userRepository.updateStatus(targetUserId, isActive, transaction);
      if (!isActive) await refreshTokenRepository.revokeAll(targetUserId, transaction);
      await auditRepository.create({
        entity_name: 'users', entity_id: updated.id,
        action: isActive ? 'ADMIN_ENABLED_USER' : 'ADMIN_DISABLED_USER',
        new_state: { is_active: isActive }, performed_by: adminId,
      }, transaction);
      return updated;
    }),
};
