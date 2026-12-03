import assert from 'node:assert/strict';
import { sequelize } from './sequelize';
import { initializeModels } from './models';
import { database as db } from './repositories';
import { authService } from '../../features/auth/auth.service';
import { userService } from '../../features/users/user.service';
import { subscriptionService } from '../../features/subscriptions/subscription.service';
import { customerService } from '../../features/customers/customer.service';
import { deliveryService, resetDeliveredMeal, getAssignedDeliveriesForDriver } from '../../features/deliveries/delivery.service';
import { adminService } from '../../features/admin/admin.service';

async function test() {
  if (process.env.CI !== 'true') throw new Error('Integration tests require isolated CI database');
  initializeModels();
  await sequelize.authenticate();

  const registered = await authService.register('9999900001', 'Customer@123', 'Test', 'Customer');
  assert.equal(registered.user.role, 'CUSTOMER');
  const login = await authService.loginWithPassword('9999900001', 'Customer@123');
  assert.equal(login.user.id, registered.user.id);
  const rotated = await authService.rotateRefreshToken(login.tokens.refresh_token);
  assert.ok(rotated.access_token);
  await assert.rejects(() => authService.rotateRefreshToken(login.tokens.refresh_token), /TOKEN_REUSED/);
  await authService.logout(registered.user.id, rotated.refresh_token);

  const admin = await db.users.create({ data: {
    phone: '9999900002', role: 'ADMIN', password_hash: 'not-used', is_active: true,
  } });
  const driver = await userService.createAdminUser({
    phone: '9999900003', role: 'DELIVERY_BOY', password: 'Driver@123',
    first_name: 'Test', last_name: 'Driver',
  }, admin.id);
  assert.equal(driver.role, 'DELIVERY_BOY');
  assert.equal((await userService.getProfile(driver.id)).phone, '9999900003');
  await userService.updateUserStatus(driver.id, false, admin.id);
  assert.equal((await userService.getProfile(driver.id)).is_active, false);
  await userService.updateUserStatus(driver.id, true, admin.id);
  assert.equal((await db.audit_logs.count({ where: { entity_id: driver.id } })), 3);

  const plan = await subscriptionService.createPlan({
    plan_code: 'CI_TEST_PLAN', name: 'CI Plan', price_per_meal: 50,
    security_deposit: 100, skip_limit: 2, buffer_days: 3,
  }, admin.id);
  assert.equal(plan.plan_code, 'CI_TEST_PLAN');

  const address = await db.delivery_addresses.create({ data: {
    user_id: registered.user.id, address_line_1: 'CI Test Street', city: 'Jaipur',
    pincode: '302001', is_active: true,
  } });
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  const end = new Date(tomorrow);
  end.setUTCDate(end.getUTCDate() + 5);
  const date = tomorrow.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const subscription = await subscriptionService.subscribeUser({
    userId: registered.user.id, planConfigId: plan.id,
    deliveryAddressId: address.id, startDate: date, endDate,
  });
  assert.equal(subscription.status, 'ACTIVE');
  await assert.rejects(() => subscriptionService.subscribeUser({
    userId: registered.user.id, planConfigId: plan.id,
    deliveryAddressId: address.id, startDate: date, endDate,
  }), /OVERLAPPING_SUBSCRIPTION/);

  const dashboard = await customerService.getDashboard(registered.user.id);
  assert.equal(dashboard.subscription?.id, subscription.id);
  assert.ok(dashboard.wallet);
  const created = await deliveryService.generateDeliveriesForSlot(date, 'LUNCH');
  assert.equal(created.generatedCount, 1, JSON.stringify(created.errors));
  const duplicate = await deliveryService.generateDeliveriesForSlot(date, 'LUNCH');
  assert.equal(duplicate.generatedCount, 0);
  const deliveries = await db.deliveries.findMany({ where: { subscription_id: subscription.id } });
  assert.equal(deliveries.length, 1);
  const skipped = await deliveryService.skipDelivery(deliveries[0].id, registered.user.id);
  assert.equal(skipped.status, 'SKIPPED');
  const pool = await db.subscriptions.findUnique({ where: { id: subscription.id } });
  assert.equal(pool.skipped_meal_pool, 1);
  assert.equal(pool.skip_balance, 1);

  const second = await deliveryService.generateDeliveriesForSlot(date, 'DINNER');
  assert.equal(second.generatedCount, 1, JSON.stringify(second.errors));
  const meal = await db.deliveries.findFirst({
    where: { subscription_id: subscription.id, slot: 'DINNER' },
  });
  assert.ok(meal);
  await db.deliveries.update({ where: { id: meal.id }, data: { driver_id: driver.id } });
  const assigned = await getAssignedDeliveriesForDriver(driver.id, date, 'DINNER');
  assert.equal(assigned.length, 1);
  const wallet = await db.subscription_wallets.findUnique({ where: { subscription_id: subscription.id } });
  await db.subscription_wallets.update({ where: { id: wallet.id }, data: { balance: 100 } });
  const box = await db.tiffin_boxes.create({ data: { qr_code: 'CI_TEST_BOX_1', status: 'IN_KITCHEN' } });

  const delivered = await deliveryService.markDelivered(meal.id, driver.id, box.id, null, 26.91, 75.78);
  assert.equal(delivered.status, 'DELIVERED');
  assert.equal(Number((await db.subscription_wallets.findUnique({ where: { id: wallet.id } })).balance), 50);
  assert.equal(await db.wallet_transactions.count({ where: { subscription_wallet_id: wallet.id } }), 1);
  const reset = await resetDeliveredMeal(meal.id);
  assert.equal(reset.status, 'PENDING');
  assert.equal(Number((await db.subscription_wallets.findUnique({ where: { id: wallet.id } })).balance), 100);
  assert.equal(await db.wallet_transactions.count({ where: { subscription_wallet_id: wallet.id } }), 2);

  const stats = await adminService.getDashboardStats();
  assert.ok(stats.total_users >= 1);
  const listing = await adminService.getSubscriptions(1, 10);
  assert.ok(listing.total >= 1);
  console.log('PASS: auth, token rotation, admin audit, plans, subscriptions, delivery, wallet, reversal, dashboard');
}
test().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
