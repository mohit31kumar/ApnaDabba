import { Router } from 'express';
import { subscribeUser, getActivePlans, createPlan } from './subscription.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole } from '../../shared/middlewares/rbac.middleware';

const router = Router();

// Customer routes
router.get('/plans', getActivePlans);
router.post('/', requireAuth, requireRole('CUSTOMER'), subscribeUser);

// Admin routes
router.post('/plans', requireAuth, requireRole('ADMIN'), createPlan);

export default router;
