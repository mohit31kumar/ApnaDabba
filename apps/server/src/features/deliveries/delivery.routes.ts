import { Router } from 'express';
import { generateDeliveries, skipMyDelivery, getDeliveryDetails, getDriverAssignedDeliveries, logDriverArrival, markDeliveryFailed, markHandoverComplete } from './delivery.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { requireRole, requireOwnership } from '../../shared/middlewares/rbac.middleware';
import { schemas, validateBody, validateParams, validateQuery } from '../../shared/middlewares/validate.middleware';

const router = Router();
router.use(requireAuth);
router.post('/generate', requireRole('ADMIN'), validateBody(schemas.generate), generateDeliveries);
router.get('/driver/assigned', requireRole('DELIVERY_BOY'), validateQuery(schemas.driverAssigned), getDriverAssignedDeliveries);
router.get('/:id', requireRole('CUSTOMER'), validateParams(schemas.idParam), requireOwnership('deliveries', 'id', 'subscriptions.user_id'), getDeliveryDetails);
router.post('/:id/skip', requireRole('CUSTOMER'), validateParams(schemas.idParam), skipMyDelivery);
router.get('/:id/driver/assigned', requireRole('DELIVERY_BOY'), validateParams(schemas.idParam), validateQuery(schemas.driverAssigned), getDriverAssignedDeliveries);
router.post('/:id/driver/arrive', requireRole('DELIVERY_BOY'), validateParams(schemas.idParam), validateBody(schemas.coords), logDriverArrival);
router.post('/:id/driver/fail', requireRole('DELIVERY_BOY'), validateParams(schemas.idParam), validateBody(schemas.coords), markDeliveryFailed);
router.post('/:id/driver/deliver', requireRole('DELIVERY_BOY'), validateParams(schemas.idParam), validateBody(schemas.handover), markHandoverComplete);
export default router;
