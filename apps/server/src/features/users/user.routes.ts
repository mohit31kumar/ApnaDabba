import { Router } from 'express';
import { getMyProfile, getAllUsers, createAdminUser, updateUserStatus } from './user.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole } from '../../shared/middlewares/rbac.middleware';
import { schemas, validateBody, validateQuery, validateParams } from '../../shared/middlewares/validate.middleware';

const router = Router();
router.use(requireAuth);
router.get('/me', getMyProfile);
router.get('/', requireRole('ADMIN'), validateQuery(schemas.userList), getAllUsers);
router.post('/', requireRole('ADMIN'), validateBody(schemas.adminUser), createAdminUser);
router.patch('/:id/status', requireRole('ADMIN'), validateParams(schemas.idParam), validateBody(schemas.active), updateUserStatus);
export default router;
