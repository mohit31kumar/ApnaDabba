import { bufferRepository as db } from './buffer.repository';

function todayUTC(): string { return new Date().toISOString().slice(0, 10); }

export const bufferService = {
  async processBufferTransitions() {
    const today = todayUTC();
    const candidates = await db.subscriptions.findMany({ where: { status: 'ACTIVE', end_date: { lt: today } } });
    let count = 0;
    for (const candidate of candidates) {
      const changed = await db.transaction(async tx => {
        const sub = await tx.subscriptions.findUnique({ where: { id: candidate.id }, lock: true });
        if (!sub || sub.status !== 'ACTIVE' || sub.end_date >= today) return false;
        const expiry = new Date(sub.end_date + 'T00:00:00.000Z');
        expiry.setUTCDate(expiry.getUTCDate() + sub.buffer_days_snapshot);
        await tx.subscriptions.update({
          where: { id: sub.id }, data: {
            status: 'BUFFER', buffer_start_date: sub.end_date,
            buffer_expiry_date: expiry.toISOString().slice(0, 10),
            buffer_meals_remaining: sub.skipped_meal_pool,
          },
        });
        await tx.audit_logs.create({ data: {
          entity_name: 'subscriptions', entity_id: sub.id, action: 'SYSTEM_BUFFER_ACTIVATED',
          new_state: { status: 'BUFFER', meals_transferred: sub.skipped_meal_pool },
        } });
        return true;
      });
      if (changed) count++;
    }
    return count;
  },
  async processBufferExpirations() {
    const today = todayUTC();
    const candidates = await db.subscriptions.findMany({ where: { status: 'BUFFER', buffer_expiry_date: { lt: today } } });
    let count = 0;
    for (const candidate of candidates) {
      const changed = await db.transaction(async tx => {
        const sub = await tx.subscriptions.findUnique({ where: { id: candidate.id }, lock: true });
        if (!sub || sub.status !== 'BUFFER' || !sub.buffer_expiry_date || sub.buffer_expiry_date >= today) return false;
        await tx.subscriptions.update({ where: { id: sub.id }, data: { status: 'EXPIRED', buffer_meals_remaining: 0 } });
        await tx.deliveries.updateMany({
          where: { subscription_id: sub.id, status: 'PENDING', is_buffer_meal: true },
          data: { status: 'EXPIRED_BUFFER' },
        });
        await tx.audit_logs.create({ data: {
          entity_name: 'subscriptions', entity_id: sub.id, action: 'SYSTEM_BUFFER_EXPIRED',
          new_state: { status: 'EXPIRED', meals_lost: sub.buffer_meals_remaining },
        } });
        return true;
      });
      if (changed) count++;
    }
    return count;
  },
};
