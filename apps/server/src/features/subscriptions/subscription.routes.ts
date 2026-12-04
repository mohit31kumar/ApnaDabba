import { Router } from 'express';
import { subscribeUser, getActivePlans, createPlan } from './subscription.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole } from '../../shared/middlewares/rbac.middleware';
import { schemas, validateBody } from '../../shared/middlewares/validate.middleware';

const router = Router();
router.get('/plans', getActivePlans);
router.post('/', requireAuth, requireRole('CUSTOMER'), validateBody(schemas.subscribe), subscribeUser);
router.post('/plans', requireAuth, requireRole('ADMIN'), validateBody(schemas.plan), createPlan);
export default router;
