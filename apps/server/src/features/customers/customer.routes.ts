import { Router } from 'express';
import { getDashboard, getDeliveryByDateSlot } from './customer.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole } from '../../shared/middlewares/rbac.middleware';
import { schemas, validateQuery } from '../../shared/middlewares/validate.middleware';

const router = Router();
router.use(requireAuth, requireRole('CUSTOMER'));
router.get('/dashboard', getDashboard);
router.get('/deliveries/by-date', validateQuery(schemas.deliveryByDate), getDeliveryByDateSlot);
export default router;
