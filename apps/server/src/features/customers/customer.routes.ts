import { Router } from 'express';
import { getDashboard, getDeliveryByDateSlot } from './customer.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole } from '../../shared/middlewares/rbac.middleware';

const router = Router();

router.get('/dashboard', requireAuth, requireRole('CUSTOMER'), getDashboard);
router.get('/deliveries/by-date', requireAuth, requireRole('CUSTOMER'), getDeliveryByDateSlot);

export default router;
