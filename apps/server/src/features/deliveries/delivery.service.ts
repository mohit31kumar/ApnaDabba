import { deliveryRepository as db } from './delivery.repository';
import { logger } from '../../shared/utils/logger';

type Slot = 'LUNCH' | 'DINNER';
function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('INVALID_DATE');
  const parsed = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('INVALID_DATE');
  return parsed;
}
function activeFor(sub: any, date: string): boolean {
  if (sub.status === 'ACTIVE') return sub.start_date <= date && sub.end_date >= date;
  return sub.status === 'BUFFER' && sub.buffer_expiry_date >= date && sub.buffer_meals_remaining > 0;
}
function isPending(status: string): boolean { return status === 'PENDING' || status === 'DISPATCHED'; }

export const deliveryService = {
  async generateDeliveriesForSlot(targetDate: string, slot: Slot) {
    const target = parseDate(targetDate);
    if (slot !== 'LUNCH' && slot !== 'DINNER') throw new Error('INVALID_STATE');
    const cutoffTime = new Date(target);
    cutoffTime.setHours(slot === 'LUNCH' ? 10 : 16, 0, 0, 0);
    const candidates = await db.subscriptions.findMany({ where: {
      OR: [
        { status: 'ACTIVE', start_date: { lte: targetDate }, end_date: { gte: targetDate } },
        { status: 'BUFFER', buffer_expiry_date: { gte: targetDate }, buffer_meals_remaining: { gt: 0 } },
      ],
    } });
    let generatedCount = 0;
    const errors: { sub_id: string; error: string }[] = [];
    for (const candidate of candidates) {
      try {
        const created = await db.transaction(async tx => {
          // Serialize slots and buffer balance for each subscription.
          const sub = await tx.subscriptions.findUnique({ where: { id: candidate.id }, lock: true });
          if (!sub || !activeFor(sub, targetDate)) return false;
          const user = await tx.users.findUnique({ where: { id: sub.user_id }, select: { is_active: true } });
          if (!user?.is_active) return false;
          const tracker = await tx.tiffin_tracker.findUnique({ where: { subscription_id: sub.id } });
          const isBuffer = sub.status === 'BUFFER';
          await tx.deliveries.create({ data: {
            subscription_id: sub.id, delivery_date: targetDate, slot,
            status: tracker && tracker.tiffins_due >= 2 ? 'BLOCKED_TIFFIN_DEBT' : 'PENDING',
            cutoff_time: cutoffTime, is_buffer_meal: isBuffer,
          } });
          if (isBuffer) await tx.subscriptions.update({
            where: { id: sub.id }, data: { buffer_meals_remaining: { decrement: 1 } },
          });
          return true;
        });
        if (created) generatedCount++;
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
          logger.warn('Duplicate delivery skipped', { subscription: candidate.id, date: targetDate, slot });
        } else {
          errors.push({ sub_id: candidate.id, error: error instanceof Error ? error.message : 'UNKNOWN' });
        }
      }
    }
    return { generatedCount, errors };
  },

  async skipDelivery(deliveryId: string, customerId: string) {
    return db.transaction(async tx => {
      const reference = await tx.deliveries.findUnique({ where: { id: deliveryId } });
      if (!reference) throw new Error('DELIVERY_NOT_FOUND');
      // Lock parent before delivery to match all other subscription operations.
      const sub = await tx.subscriptions.findUnique({ where: { id: reference.subscription_id }, lock: true });
      if (!sub || sub.user_id !== customerId) throw new Error('FORBIDDEN');
      const delivery = await tx.deliveries.findUnique({ where: { id: deliveryId }, lock: true });
      if (!delivery || delivery.status !== 'PENDING') throw new Error('INVALID_STATE');
      if (delivery.is_buffer_meal) throw new Error('CANNOT_SKIP_BUFFER_MEAL');
      if (new Date().getTime() >= new Date(delivery.cutoff_time).getTime()) throw new Error('CUTOFF_TIME_PASSED');
      if (sub.skip_balance <= 0) throw new Error('NO_SKIPS_REMAINING');
      const [updated] = await Promise.all([
        tx.deliveries.update({ where: { id: deliveryId }, data: { status: 'SKIPPED' } }),
        tx.subscriptions.update({ where: { id: sub.id }, data: {
          skip_balance: { decrement: 1 }, skipped_meal_pool: { increment: 1 },
        } }),
      ]);
      return updated;
    });
  },

  async getAssignedDeliveries(driverId: string, date: string, slot: Slot) {
    parseDate(date);
    return db.deliveries.findMany({
      where: { driver_id: driverId, delivery_date: date, slot, status: { in: ['DISPATCHED', 'PENDING'] } },
      include: { subscriptions: {
        include: {
          delivery_addresses: true,
          users: { select: { first_name: true, last_name: true, phone: true } },
        },
      } },
      orderBy: { subscriptions: { delivery_address_id: 'asc' } },
    });
  },

  async markArrivedOrFailed(deliveryId: string, driverId: string, status: 'ARRIVED_AT_LOCATION' | 'FAILED', lat: number, lng: number) {
    return db.transaction(async tx => {
      const delivery = await tx.deliveries.findUnique({ where: { id: deliveryId }, lock: true });
      if (!delivery) throw new Error('DELIVERY_NOT_FOUND');
      if (!delivery.driver_id || delivery.driver_id !== driverId) throw new Error('FORBIDDEN');
      if (!isPending(delivery.status)) throw new Error(delivery.status === 'DELIVERED' ? 'ALREADY_PROCESSED' : 'INVALID_STATE');
      await tx.route_logs.create({ data: {
        delivery_boy_id: driverId, delivery_id: deliveryId, lat, lng,
        event: status === 'ARRIVED_AT_LOCATION' ? 'ARRIVED_AT_LOCATION' : 'DELIVERY_ATTEMPTED',
      } });
      if (status === 'FAILED') return tx.deliveries.update({ where: { id: deliveryId }, data: { status: 'FAILED' } });
      return delivery;
    });
  },

  async markDelivered(deliveryId: string, driverId: string, tiffinBoxId: string, returnedTiffinBoxId: string | null, lat: number, lng: number) {
    if (tiffinBoxId === returnedTiffinBoxId) throw new Error('INVALID_STATE');
    const reference = await db.deliveries.findUnique({ where: { id: deliveryId } });
    if (!reference) throw new Error('DELIVERY_NOT_FOUND');

    const result = await db.transaction(async tx => {
      const sub = await tx.subscriptions.findUnique({ where: { id: reference.subscription_id }, lock: true });
      if (!sub) throw new Error('DATA_INTEGRITY_ERROR');
      const delivery = await tx.deliveries.findUnique({ where: { id: deliveryId }, lock: true });
      if (!delivery) throw new Error('DELIVERY_NOT_FOUND');
      if (delivery.driver_id !== driverId || !delivery.driver_id) throw new Error('FORBIDDEN');
      if (!isPending(delivery.status)) throw new Error(delivery.status === 'DELIVERED' ? 'ALREADY_PROCESSED' : 'INVALID_STATE');

      const tracker = await tx.tiffin_tracker.findUnique({ where: { subscription_id: sub.id }, lock: true });
      if (!tracker) throw new Error('DATA_INTEGRITY_ERROR');
      if (tracker.tiffins_due >= 2) {
        // Commit the blocked state even though the API returns a conflict.
        await tx.deliveries.update({ where: { id: deliveryId }, data: { status: 'BLOCKED_TIFFIN_DEBT' } });
        return { blocked: true as const };
      }

      const mealCost = Number(sub.price_per_meal_snapshot);
      if (!Number.isFinite(mealCost) || mealCost <= 0) throw new Error('INVALID_PRICE_CONFIGURATION');
      let wallet: any = null;
      if (!delivery.is_buffer_meal) {
        wallet = await tx.subscription_wallets.findUnique({ where: { subscription_id: sub.id }, lock: true });
        if (!wallet) throw new Error('DATA_INTEGRITY_ERROR');
        if (Number(wallet.balance) < mealCost) throw new Error('INSUFFICIENT_BALANCE');
      }

      // Lock boxes in stable order to avoid cross-delivery assignment races and deadlocks.
      const ids = [tiffinBoxId, ...(returnedTiffinBoxId ? [returnedTiffinBoxId] : [])].sort();
      const boxes = new Map<string, any>();
      for (const id of ids) boxes.set(id, await tx.tiffin_boxes.findUnique({ where: { id }, lock: true }));
      const outgoing = boxes.get(tiffinBoxId);
      if (!outgoing) throw new Error('TIFFIN_NOT_FOUND');
      if (outgoing.status !== 'IN_KITCHEN') throw new Error('TIFFIN_ALREADY_WITH_CUSTOMER');
      if (returnedTiffinBoxId) {
        const returned = boxes.get(returnedTiffinBoxId);
        if (!returned) throw new Error('RETURNED_TIFFIN_NOT_FOUND');
        if (returned.status !== 'WITH_CUSTOMER') throw new Error('RETURNED_TIFFIN_NOT_OWNED');
        const previousDelivery = await tx.deliveries.findFirst({ where: {
          subscription_id: sub.id, tiffin_box_id: returnedTiffinBoxId, status: 'DELIVERED',
        } });
        if (!previousDelivery) throw new Error('RETURNED_TIFFIN_NOT_OWNED');
      }
      const updated = await tx.deliveries.updateMany({ where: {
        id: deliveryId, status: { in: ['PENDING', 'DISPATCHED'] },
      }, data: {
        status: 'DELIVERED', delivered_at: new Date(), tiffin_box_id: tiffinBoxId,
        location_locked: true, location_locked_at: new Date(),
      } });
      if (!updated.count) throw new Error('DELIVERY_ALREADY_COMPLETED');
      await tx.tiffin_tracker.update({ where: { id: tracker.id }, data: {
        tiffins_due: tracker.tiffins_due + (returnedTiffinBoxId ? 0 : 1),
      } });
      await tx.tiffin_events.create({ data: { tiffin_box_id: tiffinBoxId, delivery_id: deliveryId, action: 'DELIVERED', performed_by: driverId } });
      if (returnedTiffinBoxId) {
        await tx.tiffin_events.create({ data: { tiffin_box_id: returnedTiffinBoxId, delivery_id: deliveryId, action: 'COLLECTED', performed_by: driverId } });
        await tx.tiffin_boxes.update({ where: { id: returnedTiffinBoxId }, data: { status: 'IN_KITCHEN' } });
      }
      await tx.tiffin_boxes.update({ where: { id: tiffinBoxId }, data: { status: 'WITH_CUSTOMER' } });
      if (!delivery.is_buffer_meal) {
        await tx.subscription_wallets.update({ where: { id: wallet.id }, data: { balance: { decrement: mealCost } } });
        await tx.wallet_transactions.create({ data: {
          subscription_wallet_id: wallet.id, amount: mealCost, transaction_type: 'DEBIT',
          transaction_category: 'MEAL_DEDUCTION', reference_id: deliveryId,
          description: 'Meal deduction for delivery ' + deliveryId,
        } });
      }
      await tx.route_logs.create({ data: {
        delivery_boy_id: driverId, delivery_id: deliveryId, lat, lng, event: 'HANDOVER_COMPLETE',
      } });
      return { blocked: false as const, delivery: await tx.deliveries.findUnique({ where: { id: deliveryId } }) };
    });
    if (result.blocked) throw new Error('BLOCKED_TIFFIN_DEBT');
    return result.delivery;
  },
};

export async function resetDeliveredMeal(deliveryId: string) {
  const reference = await db.deliveries.findUnique({ where: { id: deliveryId } });
  if (!reference) throw new Error('DELIVERY_NOT_FOUND');
  return db.transaction(async tx => {
    const sub = await tx.subscriptions.findUnique({ where: { id: reference.subscription_id }, lock: true });
    if (!sub) throw new Error('DATA_INTEGRITY_ERROR');
    const delivery = await tx.deliveries.findUnique({ where: { id: deliveryId }, lock: true });
    if (!delivery || delivery.status !== 'DELIVERED') throw new Error('INVALID_DELIVERY_STATE');
    const cost = Number(sub.price_per_meal_snapshot);
    if (!Number.isFinite(cost) || cost <= 0) throw new Error('INVALID_PRICE_CONFIGURATION');
    const tracker = await tx.tiffin_tracker.findUnique({ where: { subscription_id: sub.id }, lock: true });
    if (tracker) await tx.tiffin_tracker.update({ where: { id: tracker.id }, data: {
      tiffins_due: Math.max(0, tracker.tiffins_due - 1),
    } });
    if (!delivery.is_buffer_meal) {
      const wallet = await tx.subscription_wallets.findUnique({ where: { subscription_id: sub.id }, lock: true });
      if (!wallet) throw new Error('WALLET_NOT_FOUND');
      await tx.subscription_wallets.update({ where: { id: wallet.id }, data: { balance: { increment: cost } } });
      await tx.wallet_transactions.create({ data: {
        subscription_wallet_id: wallet.id, amount: cost, transaction_type: 'CREDIT',
        transaction_category: 'DELIVERY_REVERSAL', reference_id: deliveryId,
        description: 'Reversal for delivery ' + deliveryId,
      } });
    }
    const updated = await tx.deliveries.updateMany({ where: { id: deliveryId, status: 'DELIVERED' }, data: { status: 'PENDING' } });
    if (!updated.count) throw new Error('DELIVERY_ALREADY_RESET');
    return tx.deliveries.findUnique({ where: { id: deliveryId }, include: {
      subscriptions: { include: { subscription_wallets: true, tiffin_tracker: true } },
    } });
  });
}

export async function getAssignedDeliveriesForDriver(driverId: string, dateString: string, slot?: Slot) {
  parseDate(dateString);
  return db.deliveries.findMany({
    where: { driver_id: driverId, delivery_date: dateString, ...(slot ? { slot } : {}) },
    select: { id: true, delivery_date: true, slot: true, status: true, subscription_id: true },
    orderBy: { delivery_date: 'asc' },
  });
}
