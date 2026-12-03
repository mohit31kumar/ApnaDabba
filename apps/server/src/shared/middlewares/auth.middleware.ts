import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authRepository } from '../../features/auth/auth.repository';
import { env } from '../../config/env';
import { validators } from '../utils/validators';

const roles = new Set(['CUSTOMER', 'ADMIN', 'DELIVERY_BOY']);
const temporaryAllowed = new Set(['/api/v1/auth/change-password', '/api/v1/auth/logout', '/api/v1/auth/logout-all', '/api/v1/users/me']);

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authorization = req.get('authorization');
  if (!authorization || !/^Bearer [^\s]+$/i.test(authorization)) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Bearer access token required.' });
    return;
  }
  try {
    const payload = jwt.verify(authorization.slice(7), env.JWT_SECRET, {
      algorithms: ['HS256'], issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE,
    });
    if (typeof payload !== 'object' || payload.token_use !== 'access' ||
        typeof payload.id !== 'string' || typeof payload.sid !== 'string' ||
        !validators.isUUID(payload.id) || !validators.isUUID(payload.sid)) {
      res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Invalid access token.' });
      return;
    }
    // Reads the *current* role and active status; checks session revocation on every request.
    const session = await authRepository.refresh_tokens.findUnique({
      where: { id: payload.sid, user_id: payload.id, revoked: false },
      include: { users: { select: { id: true, role: true, is_active: true, is_temp_password: true } } },
    });
    const user = session?.users;
    if (!session || new Date(session.expires_at).getTime() <= Date.now() ||
        !user?.is_active || !roles.has(user.role)) {
      res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Session is unavailable.' });
      return;
    }
    req.user = { id: user.id, role: user.role };
    if (user.is_temp_password && !temporaryAllowed.has(req.originalUrl.split('?')[0])) {
      res.status(403).json({ success: false, error: 'PASSWORD_CHANGE_REQUIRED', message: 'Change your temporary password to continue.' });
      return;
    }
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ success: false, error: 'TOKEN_EXPIRED', message: 'Access token has expired.' });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
      res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Invalid access token.' });
      return;
    }
    next(error);
  }
}
