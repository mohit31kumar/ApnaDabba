import bcrypt from 'bcryptjs';
import { authRepository as db } from './auth.repository';
import { tokenUtils } from '../../shared/utils/token.utils';

type SafeUser = { id: string; phone: string; role: string; first_name: string | null; last_name: string | null };
function publicUser(user: SafeUser) {
  return { id: user.id, phone: user.phone, role: user.role, first_name: user.first_name, last_name: user.last_name };
}
function expiration(): Date {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}
function tokenPair(user: { id: string; role: string }, sessionId: string, refreshToken: string) {
  return {
    access_token: tokenUtils.generateAccessToken(user.id, user.role, sessionId),
    refresh_token: refreshToken,
  };
}

export const authService = {
  async register(phone: string, password: string, first_name: string, last_name: string) {
    const password_hash = await bcrypt.hash(password, 12);
    const rawRefreshToken = tokenUtils.generateRawRefreshToken();
    let result;
    try {
      result = await db.transaction(async tx => {
        if (await tx.users.findUnique({ where: { phone } })) throw new Error('PHONE_ALREADY_EXISTS');
        const user = await tx.users.create({ data: {
          phone, role: 'CUSTOMER', first_name, last_name, password_hash,
          is_temp_password: false, is_active: true,
        } });
        const session = await tx.refresh_tokens.create({ data: {
          user_id: user.id, token_hash: tokenUtils.hashRefreshToken(rawRefreshToken),
          expires_at: expiration(), revoked: false,
        } });
        return { user, session };
      });
    } catch (error) {
      if (error instanceof Error && (error.message === 'PHONE_ALREADY_EXISTS' || 'name' in error && error.name === 'SequelizeUniqueConstraintError')) {
        throw new Error('PHONE_ALREADY_EXISTS');
      }
      throw error;
    }
    return {
      user: publicUser(result.user),
      tokens: tokenPair(result.user, result.session.id, rawRefreshToken),
      force_password_change: false,
    };
  },

  async loginWithPassword(phone: string, password: string) {
    const user = await db.users.findUnique({ where: { phone } });
    // Same error for unknown users and bad passwords; avoid a direct account-enumeration oracle.
    const valid = user?.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
    if (!valid) throw new Error('INVALID_CREDENTIALS');
    if (!user.is_active) throw new Error('ACCOUNT_DISABLED');

    const rawRefreshToken = tokenUtils.generateRawRefreshToken();
    const session = await db.refresh_tokens.create({ data: {
      user_id: user.id, token_hash: tokenUtils.hashRefreshToken(rawRefreshToken),
      expires_at: expiration(), revoked: false,
    } });
    return {
      user: publicUser(user),
      tokens: tokenPair(user, session.id, rawRefreshToken),
      force_password_change: user.is_temp_password,
    };
  },

  async rotateRefreshToken(rawRefreshToken: string) {
    const token_hash = tokenUtils.hashRefreshToken(rawRefreshToken);
    const existing = await db.refresh_tokens.findUnique({ where: { token_hash } });
    if (!existing) throw new Error('INVALID_TOKEN');
    if (existing.revoked) throw new Error('TOKEN_REUSED');

    const newRaw = tokenUtils.generateRawRefreshToken();
    const output = await db.transaction(async tx => {
      // Consistent lock order: user, then token. Concurrent rotations cannot both succeed.
      const user = await tx.users.findUnique({ where: { id: existing.user_id }, lock: true });
      if (!user?.is_active) throw new Error('ACCOUNT_DISABLED');
      const current = await tx.refresh_tokens.findUnique({ where: { id: existing.id }, lock: true });
      if (!current) throw new Error('INVALID_TOKEN');
      if (current.revoked) throw new Error('TOKEN_REUSED');
      if (new Date(current.expires_at).getTime() <= Date.now()) throw new Error('INVALID_TOKEN');
      const revoked = await tx.refresh_tokens.updateMany({
        where: { id: current.id, revoked: false }, data: { revoked: true },
      });
      if (!revoked.count) throw new Error('TOKEN_REUSED');
      const session = await tx.refresh_tokens.create({ data: {
        user_id: user.id, token_hash: tokenUtils.hashRefreshToken(newRaw),
        expires_at: expiration(), revoked: false,
      } });
      return { user, session };
    });
    return tokenPair(output.user, output.session.id, newRaw);
  },

  async logout(userId: string, rawRefreshToken: string): Promise<void> {
    const token = await db.refresh_tokens.findUnique({ where: { token_hash: tokenUtils.hashRefreshToken(rawRefreshToken) } });
    if (!token || token.user_id !== userId) throw new Error('INVALID_TOKEN');
    const revoked = await db.refresh_tokens.updateMany({
      where: { id: token.id, user_id: userId, revoked: false }, data: { revoked: true },
    });
    if (!revoked.count) throw new Error('TOKEN_ALREADY_REVOKED');
  },

  async logoutAll(userId: string): Promise<void> {
    await db.refresh_tokens.updateMany({ where: { user_id: userId, revoked: false }, data: { revoked: true } });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    if (currentPassword === newPassword) throw new Error('PASSWORD_REUSED');
    const newHash = await bcrypt.hash(newPassword, 12);
    await db.transaction(async tx => {
      const user = await tx.users.findUnique({ where: { id: userId }, lock: true });
      if (!user?.is_active || !user.password_hash || !await bcrypt.compare(currentPassword, user.password_hash)) {
        throw new Error('INVALID_CREDENTIALS');
      }
      if (await bcrypt.compare(newPassword, user.password_hash)) throw new Error('PASSWORD_REUSED');
      await tx.users.update({ where: { id: userId }, data: {
        password_hash: newHash, is_temp_password: false,
      } });
      // Revoking all refresh sessions also invalidates every access token linked to them.
      await tx.refresh_tokens.updateMany({ where: { user_id: userId, revoked: false }, data: { revoked: true } });
    });
  },
};
