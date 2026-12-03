import { Router } from 'express';

import authRoutes from './features/auth/auth.routes';
import adminRoutes from './features/admin/admin.routes';
import deliveryRoutes from './features/deliveries/delivery.routes';
import userRoutes from './features/users/user.routes';
import customerRoutes from './features/customers/customer.routes';
import subscriptionRoutes from './features/subscriptions/subscription.routes';

const router = Router();

// Health check (optional)
router.get('/', (req, res) => {
  res.json({ message: 'API is running' });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/users', userRoutes);
router.use('/customer', customerRoutes);
router.use('/subscriptions', subscriptionRoutes);

export default router;