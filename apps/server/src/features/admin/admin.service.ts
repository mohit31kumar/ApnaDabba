import { adminRepository as db } from './admin.repository';
import { userService } from '../users/user.service';

export const adminService = {
  // ==========================================
  // DASHBOARD OVERVIEW
  // ==========================================
  getDashboardStats: async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [
      totalUsers,
      activeSubscriptions,
      deliveriesToday,
      blockedDeliveries,
      revenueResult,
    ] = await Promise.all([
      db.users.count({ where: { role: "CUSTOMER" } }),
      db.subscriptions.count({ where: { status: "ACTIVE" } }),
      db.deliveries.count({
        where: { delivery_date: { gte: todayStart, lte: todayEnd } },
      }),
      db.deliveries.count({
        where: {
          status: "BLOCKED_TIFFIN_DEBT",
          delivery_date: { gte: todayStart, lte: todayEnd },
        },
      }),
      db.wallet_transactions.aggregate({
        _sum: { amount: true },
        where: {
          transaction_type: "DEBIT",
          transaction_category: "MEAL_DEDUCTION",
          created_at: { gte: todayStart, lte: todayEnd },
        },
      }),
    ]);

    return {
      total_users: totalUsers,
      active_subscriptions: activeSubscriptions,
      total_deliveries_today: deliveriesToday,
      blocked_deliveries: blockedDeliveries,
      total_revenue: revenueResult?._sum?.amount ?? 0,
    };
  },

  // ==========================================
  // USER MANAGEMENT
  // ==========================================
  getUsers: async (page: number, limit: number, role?: string) => {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (role) where.role = role;

    const [users, total] = await Promise.all([
      db.users.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          phone: true,
          role: true,
          first_name: true,
          last_name: true,
          is_active: true,
          created_at: true,
        },
        orderBy: { created_at: "desc" },
      }),
      db.users.count({ where }),
    ]);

    return { users, total, page, limit };
  },

  getUserById: async (userId: string) => {
    const user = await db.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        role: true,
        first_name: true,
        last_name: true,
        is_active: true,
        created_at: true,
      },
    });
    if (!user) throw new Error("USER_NOT_FOUND");
    return user;
  },

  updateUserStatus: (userId: string, is_active: boolean, adminId: string) =>
    userService.updateUserStatus(userId, is_active, adminId),

  // ==========================================
  // SUBSCRIPTION MANAGEMENT
  // ==========================================
  getSubscriptions: async (page: number, limit: number, status?: string) => {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [subscriptions, total] = await Promise.all([
      db.subscriptions.findMany({
        where,
        skip,
        take: limit,
        include: {
          users: { select: { first_name: true, last_name: true, phone: true } },
          plan_configs: { select: { name: true, plan_code: true } },
        },
        orderBy: { created_at: "desc" },
      }),
      db.subscriptions.count({ where }),
    ]);

    return { subscriptions, total, page, limit };
  },

  getSubscriptionById: async (subscriptionId: string) => {
    const subscription = await db.subscriptions.findUnique({
      where: { id: subscriptionId },
      include: {
        users: {
          select: { id: true, first_name: true, last_name: true, phone: true },
        },
        plan_configs: true,
        delivery_addresses: true,
        subscription_wallets: true,
        tiffin_tracker: true,
      },
    });
    if (!subscription) throw new Error("SUBSCRIPTION_NOT_FOUND");
    return subscription;
  },

  updateSubscriptionStatus: (subscriptionId: string, status: string, adminId: string) =>
    db.transaction(async tx => {
      const current = await tx.subscriptions.findUnique({ where: { id: subscriptionId }, lock: true });
      if (!current) throw new Error('SUBSCRIPTION_NOT_FOUND');
      if (current.status === status) return current;
      const updated = await tx.subscriptions.update({ where: { id: subscriptionId }, data: { status } });
      await tx.audit_logs.create({ data: {
        entity_name: 'subscriptions', entity_id: subscriptionId, action: 'ADMIN_UPDATED_SUBSCRIPTION_STATUS',
        previous_state: { status: current.status }, new_state: { status }, performed_by: adminId,
      } });
      return updated;
    }),

  // ==========================================
  // DELIVERY MONITORING
  // ==========================================
  getDeliveries: async (date?: string, slot?: string, status?: string, page: number = 1, limit: number = 50) => {
    const where: any = {};
    if (date) {
      const targetDate = new Date(date);
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);
      where.delivery_date = { gte: startOfDay, lte: endOfDay };
    }
    if (slot) where.slot = slot;
    if (status) where.status = status;

    const safeLimit = Math.min(limit, 200);
    const skip = (page - 1) * safeLimit;

    const [data, total] = await Promise.all([
      db.deliveries.findMany({
        where,
        include: {
          subscriptions: {
            include: {
              users: {
                select: { first_name: true, last_name: true, phone: true },
              },
              delivery_addresses: { select: { address_line_1: true, address_line_2: true, landmark: true, city: true, pincode: true } },
            },
          },
        },
        orderBy: { created_at: "desc" },
        skip,
        take: safeLimit,
      }),
      db.deliveries.count({ where }),
    ]);

    return { data, total, page, limit: safeLimit };
  },

  // ==========================================
  // WALLET MONITORING
  // ==========================================
  getWalletBySubscriptionId: async (subscriptionId: string) => {
    const wallet = await db.subscription_wallets.findUnique({
      where: { subscription_id: subscriptionId },
    });
    if (!wallet) throw new Error("WALLET_NOT_FOUND");
    return wallet;
  },

  getWalletTransactions: async (
    subscriptionId: string,
    page: number,
    limit: number,
  ) => {
    const skip = (page - 1) * limit;

    // First ensure wallet exists
    const wallet = await db.subscription_wallets.findUnique({
      where: { subscription_id: subscriptionId },
    });
    if (!wallet) throw new Error("WALLET_NOT_FOUND");

    const [transactions, total] = await Promise.all([
      db.wallet_transactions.findMany({
        where: { subscription_wallet_id: wallet.id },
        skip,
        take: limit,
        orderBy: { created_at: "desc" },
      }),
      db.wallet_transactions.count({
        where: { subscription_wallet_id: wallet.id },
      }),
    ]);

    return { transactions, total, page, limit };
  },

  // ==========================================
  // TIFFIN TRACKING
  // ==========================================
  getTiffinDefaulters: async () => {
    return await db.tiffin_tracker.findMany({
      where: { tiffins_due: { gte: 1 } },
      include: {
        subscriptions: {
          include: {
            users: {
              select: { first_name: true, last_name: true, phone: true },
            },
          },
        },
      },
      orderBy: { updated_at: "desc" },
    });
  },

  // ==========================================
  // ALERTS SYSTEM
  // ==========================================
  getSystemAlerts: async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [negativeWallets, blockedDeliveries] = await Promise.all([
      // Alert 1: Users with negative wallet balances
      db.subscription_wallets.findMany({
        where: { balance: { lt: 0 } },
        include: {
          subscriptions: {
            include: { users: { select: { first_name: true, phone: true } } },
          },
        },
      }),

      // Alert 2: Today's blocked deliveries
      db.deliveries.findMany({
        where: {
          status: "BLOCKED_TIFFIN_DEBT",
          delivery_date: { gte: todayStart },
        },
        include: {
          subscriptions: {
            include: { users: { select: { first_name: true, phone: true } } },
          },
        },
      }),
    ]);

    return {
      negative_wallets: negativeWallets,
      blocked_deliveries: blockedDeliveries,
    };
  },
};
