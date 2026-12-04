import { customerRepository as db } from './customer.repository';
import { businessDate } from '../../shared/utils/business-time';

export const customerService = {

  getDeliveryBySubscriptionDateSlot: async (customerId: string, date: string, slot: 'LUNCH' | 'DINNER') => {
    const subscription = await db.subscriptions.findFirst({
      where: {
        user_id: customerId,
        status: { in: ['ACTIVE', 'BUFFER'] },
      },
      select: { id: true },
    });

    if (!subscription) return null;

    const delivery = await db.deliveries.findFirst({
      where: {
        subscription_id: subscription.id,
        delivery_date: date,
        slot: slot,
      },
      include: {
        subscriptions: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    return delivery;
  },

  getDashboard: async (customerId: string) => {
    const today = businessDate();

    const subscription = await db.subscriptions.findFirst({
      where: {
        user_id: customerId,
        status: { in: ['ACTIVE', 'BUFFER'] },
      },
      include: {
        subscription_wallets: true,
        plan_configs: true,
        delivery_addresses: true,
      },
    });

    if (!subscription) {
      return {
        subscription: null,
        wallet: null,
        todayDeliveries: [],
        upcomingDeliveries: [],
      };
    }

    const { subscription_wallets, ...subscriptionData } = subscription;

    const todayDeliveries = await db.deliveries.findMany({
      where: {
        subscription_id: subscription.id,
        delivery_date: today,
      },
      orderBy: { slot: 'asc' },
    });

    const upcomingDeliveries = await db.deliveries.findMany({
      where: {
        subscription_id: subscription.id,
        delivery_date: { gt: today },
      },
      orderBy: { delivery_date: 'asc' },
      take: 5,
    });

    return {
      subscription: subscriptionData,
      wallet: subscription_wallets || null,
      todayDeliveries,
      upcomingDeliveries,
    };
  },
};
