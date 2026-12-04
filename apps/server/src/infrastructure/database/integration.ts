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
import { bufferService } from '../../features/subscriptions/buffer.service';
import { addBusinessDays, businessDate, businessDateTime } from '../../shared/utils/business-time';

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
  await assert.rejects(() => authService.rotateRefreshToken(rotated.refresh_token), /TOKEN_REUSED/);
  const logoutEverywhere = await authService.loginWithPassword('9999900001', 'Customer@123');
  await authService.logoutAll(registered.user.id);
  await assert.rejects(() => authService.rotateRefreshToken(logoutEverywhere.tokens.refresh_token), /TOKEN_REUSED/);

  const admin = await db.users.create({ data: {
    phone: '9999900002', role: 'ADMIN', password_hash: 'not-used', is_active: true,
  } });
  const driver = await userService.createAdminUser({
    phone: '9999900003', role: 'DELIVERY_BOY', password: 'Driver@123',
    first_name: 'Test', last_name: 'Driver',
  }, admin.id);
  assert.equal(driver.role, 'DELIVERY_BOY');
  const temp = await authService.loginWithPassword('9999900003', 'Driver@123');
  assert.equal(temp.force_password_change, true);
  await authService.changePassword(driver.id, 'Driver@123', 'DriverNew@123');
  await assert.rejects(() => authService.rotateRefreshToken(temp.tokens.refresh_token), /TOKEN_REUSED/);
  await assert.rejects(() => authService.loginWithPassword('9999900003', 'Driver@123'), /INVALID_CREDENTIALS/);
  assert.equal((await authService.loginWithPassword('9999900003', 'DriverNew@123')).force_password_change, false);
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
  assert.equal(businessDate(new Date('2026-12-03T19:00:00.000Z')), '2026-12-04');
  assert.equal(businessDateTime('2026-12-04', 10).toISOString(), '2026-12-04T04:30:00.000Z');
  const date = addBusinessDays(businessDate(), 1);
  const endDate = addBusinessDays(date, 5);
  const tomorrow = new Date(date + 'T00:00:00.000Z');

  const subscription = await subscriptionService.subscribeUser({
    userId: registered.user.id, planConfigId: plan.id,
    deliveryAddressId: address.id, startDate: date, endDate,
  });
  assert.equal(subscription.status, 'ACTIVE');
  await assert.rejects(() => subscriptionService.subscribeUser({
    userId: registered.user.id, planConfigId: plan.id,
    deliveryAddressId: address.id, startDate: date, endDate,
  }), /OVERLAPPING_SUBSCRIPTION/);

  const other = await authService.register('9999900004', 'Another@123', 'Another', 'Customer');
  const otherAddress = await db.delivery_addresses.create({ data: {
    user_id: other.user.id, address_line_1: 'Parallel Tests', city: 'Jaipur',
    pincode: '302001', is_active: true,
  } });
  const concurrent = await Promise.allSettled([0, 1].map(() => subscriptionService.subscribeUser({
    userId: other.user.id, planConfigId: plan.id, deliveryAddressId: otherAddress.id,
    startDate: date, endDate,
  })));
  assert.equal(concurrent.filter(entry => entry.status === 'fulfilled').length, 1, 'Only one parallel subscription should succeed');
  assert.equal(concurrent.filter(entry => entry.status === 'rejected').length, 1, 'Overlapping duplicate should fail');


  const dashboard = await customerService.getDashboard(registered.user.id);
  assert.equal(dashboard.subscription?.id, subscription.id);
  assert.ok(dashboard.wallet);
  const created = await deliveryService.generateDeliveriesForSlot(date, 'LUNCH');
  assert.equal(created.generatedCount, 2, JSON.stringify(created.errors));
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
  assert.equal(second.generatedCount, 2, JSON.stringify(second.errors));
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

  // Same delivery cannot be charged twice, even when both requests run concurrently.
  const secondBox = await db.tiffin_boxes.create({ data: { qr_code: 'CI_TEST_BOX_2', status: 'IN_KITCHEN' } });
  const duplicateHandover = await Promise.allSettled([0, 1].map(() =>
    deliveryService.markDelivered(meal.id, driver.id, secondBox.id, null, 26.91, 75.78)));
  assert.equal(duplicateHandover.filter(entry => entry.status === 'fulfilled').length, 1);
  assert.equal(Number((await db.subscription_wallets.findUnique({ where: { id: wallet.id } })).balance), 50);
  assert.equal(await db.wallet_transactions.count({ where: { subscription_wallet_id: wallet.id } }), 3);
  await resetDeliveredMeal(meal.id);

  const next = new Date(tomorrow);
  next.setUTCDate(next.getUTCDate() + 1);
  const nextDate = next.toISOString().slice(0, 10);
  await deliveryService.generateDeliveriesForSlot(nextDate, 'LUNCH');
  await deliveryService.generateDeliveriesForSlot(nextDate, 'DINNER');
  const later = await db.deliveries.findMany({ where: { subscription_id: subscription.id, delivery_date: nextDate } });
  assert.equal(later.length, 2);
  for (const delivery of later) await db.deliveries.update({ where: { id: delivery.id }, data: { driver_id: driver.id } });
  const [a, b] = await Promise.all([
    db.tiffin_boxes.create({ data: { qr_code: 'CI_TEST_BOX_3', status: 'IN_KITCHEN' } }),
    db.tiffin_boxes.create({ data: { qr_code: 'CI_TEST_BOX_4', status: 'IN_KITCHEN' } }),
  ]);
  await db.subscription_wallets.update({ where: { id: wallet.id }, data: { balance: 50 } });
  const competing = await Promise.allSettled([
    deliveryService.markDelivered(later[0].id, driver.id, a.id, null, 26.91, 75.78),
    deliveryService.markDelivered(later[1].id, driver.id, b.id, null, 26.91, 75.78),
  ]);
  assert.equal(competing.filter(entry => entry.status === 'fulfilled').length, 1, 'Only one meal should charge final wallet balance');
  assert.equal(competing.filter(entry => entry.status === 'rejected').length, 1);
  assert.equal(Number((await db.subscription_wallets.findUnique({ where: { id: wallet.id } })).balance), 0);

  // Buffer transitions are idempotent and must not duplicate their audits.
  const past = new Date(tomorrow);
  past.setUTCDate(past.getUTCDate() - 2);
  await db.subscriptions.update({ where: { id: subscription.id }, data: {
    end_date: past.toISOString().slice(0, 10), status: 'ACTIVE',
  } });
  assert.equal(await bufferService.processBufferTransitions(), 1);
  assert.equal(await bufferService.processBufferTransitions(), 0);
  await db.subscriptions.update({ where: { id: subscription.id }, data: {
    buffer_expiry_date: past.toISOString().slice(0, 10),
  } });
  assert.equal(await bufferService.processBufferExpirations(), 1);
  assert.equal(await bufferService.processBufferExpirations(), 0);

  const stats = await adminService.getDashboardStats();
  assert.ok(stats.total_users >= 1);
  const listing = await adminService.getSubscriptions(1, 10);
  assert.ok(listing.total >= 1);
  console.log('PASS: auth, session revocation, password reset, audited admin actions, concurrent subscriptions, delivery concurrency, wallets, buffer transitions');
}
test().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
