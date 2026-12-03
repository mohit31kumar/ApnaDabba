import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../../config/env';

export const ACCESS_TOKEN_EXPIRY = '15m';
export const tokenUtils = {
  generateAccessToken(userId: string, role: string): string {
    return jwt.sign(
      { id: userId, role, token_use: 'access' },
      env.JWT_SECRET,
      { algorithm: 'HS256', issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, expiresIn: ACCESS_TOKEN_EXPIRY },
    );
  },
  generateRawRefreshToken(): string {
    return crypto.randomBytes(40).toString('hex');
  },
  hashRefreshToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  },
};
