import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, loginWithPassword, refreshToken, logout, logoutAll, changePassword } from './auth.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { schemas, validateBody } from '../../shared/middlewares/validate.middleware';

const router = Router();
const limiter = (limit: number, windowMs: number) => rateLimit({
  windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { success: false, error: 'TOO_MANY_ATTEMPTS', message: 'Too many attempts. Try again later.' },
});
router.post('/register', limiter(5, 60 * 60 * 1000), validateBody(schemas.register), register);
router.post('/login/password', limiter(8, 15 * 60 * 1000), validateBody(schemas.login), loginWithPassword);
router.post('/refresh', limiter(20, 15 * 60 * 1000), validateBody(schemas.refresh), refreshToken);
router.post('/change-password', requireAuth, validateBody(schemas.changePassword), changePassword);
router.post('/logout', requireAuth, validateBody(schemas.refresh), logout);
router.post('/logout-all', requireAuth, logoutAll);
export default router;
