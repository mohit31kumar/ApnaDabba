import { FindOptions, Includeable, Model, ModelStatic, Op, Transaction, UniqueConstraintError, literal } from 'sequelize';
import { sequelize } from './sequelize';
import { initializeModels } from './models';

/** A Sequelize-backed repository interface preserving existing service query shapes. */
type Query = {
  where?: Record<string, any>;
  select?: Record<string, any>;
  include?: Record<string, any>;
  orderBy?: Record<string, any>;
  skip?: number;
  take?: number;
  data?: Record<string, any>;
  _sum?: Record<string, boolean>;
  lock?: boolean;
};
type Row = Record<string, any>;
const operators: Record<string, symbol> = {
  in: Op.in, notIn: Op.notIn, lt: Op.lt, lte: Op.lte,
  gt: Op.gt, gte: Op.gte, not: Op.ne, equals: Op.eq,
};

function getModel(table: string): ModelStatic<Model> {
  initializeModels();
  const model = sequelize.models[table] as ModelStatic<Model> | undefined;
  if (!model) throw new Error('Unknown repository: ' + table);
  return model;
}
function dateOnly(value: any, enabled: boolean): any {
  return enabled && value instanceof Date ? value.toISOString().slice(0, 10) : value;
}
function isDateOnly(model: ModelStatic<Model>, field: string): boolean {
  return (model.getAttributes()[field]?.type as { key?: string } | undefined)?.key === 'DATEONLY';
}
function convertWhere(model: ModelStatic<Model>, where?: Row): any {
  if (!where) return undefined;
  const out: Record<PropertyKey, any> = {};
  for (const [field, value] of Object.entries(where)) {
    if (field === 'OR' || field === 'AND') {
      out[field === 'OR' ? Op.or : Op.and] = (value as Row[]).map(item => convertWhere(model, item));
    } else if (field === 'NOT') {
      out[Op.not] = convertWhere(model, value);
    } else {
      if (!model.getAttributes()[field]) throw new Error('Unknown filter field: ' + model.name + '.' + field);
      if (value !== null && typeof value === 'object' && !(value instanceof Date) && !Array.isArray(value)) {
        const comparison: Record<PropertyKey, any> = {};
        for (const [operation, operand] of Object.entries(value)) {
          const symbol = operators[operation];
          if (!symbol) throw new Error('Unsupported filter operator: ' + operation);
          comparison[symbol] = Array.isArray(operand)
            ? operand.map(x => dateOnly(x, isDateOnly(model, field)))
            : dateOnly(operand, isDateOnly(model, field));
        }
        out[field] = comparison;
      } else {
        out[field] = dateOnly(value, isDateOnly(model, field));
      }
    }
  }
  return out;
}
function attributes(model: ModelStatic<Model>, spec?: Query): string[] | undefined {
  if (!spec?.select) return undefined;
  const fields = Object.entries(spec.select).filter(([key, value]) => value === true && model.getAttributes()[key]).map(([key]) => key);
  return fields.length ? fields : ['id'];
}
function includes(model: ModelStatic<Model>, spec?: Query): Includeable[] | undefined {
  const requested = spec?.include ?? spec?.select;
  if (!requested) return undefined;
  return Object.entries(requested).flatMap(([key, selection]) => {
    if (!selection || !model.associations[key]) return [];
    const child = selection === true ? {} : selection as Query;
    const target = model.associations[key].target as ModelStatic<Model>;
    const nested = includes(target, child);
    const selected = attributes(target, child);
    return [{
      association: key,
      required: false,
      ...(selected ? { attributes: selected } : {}),
      ...(nested && nested.length ? { include: nested } : {}),
    }];
  });
}
function sort(model: ModelStatic<Model>, orderBy?: Row): any[] | undefined {
  if (!orderBy) return undefined;
  return Object.entries(orderBy).map(([key, value]) => {
    if (typeof value === 'object' && value !== null) {
      const assoc = model.associations[key];
      if (!assoc) throw new Error('Unknown relation sort field: ' + key);
      const [childKey, childDir] = Object.entries(value)[0];
      return [{ model: assoc.target, as: key }, childKey, String(childDir).toUpperCase()];
    }
    return [key, String(value).toUpperCase()];
  });
}
function project(value: any, spec?: Query): any {
  if (value == null || !spec?.select) return value;
  if (Array.isArray(value)) return value.map(item => project(item, spec));
  const out: Row = {};
  for (const [key, config] of Object.entries(spec.select)) {
    if (config === true) out[key] = value[key];
    else if (config && typeof config === 'object') out[key] = project(value[key], config as Query);
  }
  return out;
}
function writeValues(model: ModelStatic<Model>, values: Row, update = false): Row {
  const out: Row = {};
  for (const [field, value] of Object.entries(values)) {
    if (!model.getAttributes()[field]) throw new Error('Unknown write field: ' + model.name + '.' + field);
    if (value && typeof value === 'object' && !(value instanceof Date) && !Array.isArray(value)
      && ('increment' in value || 'decrement' in value)) {
      const change = 'increment' in value ? Number(value.increment) : -Number(value.decrement);
      if (!Number.isFinite(change)) throw new Error('INVALID_ATOMIC_INCREMENT');
      const escaped = String.fromCharCode(96) + field.replace(/[^a-zA-Z0-9_]/g, '') + String.fromCharCode(96);
      out[field] = literal(escaped + ' + (' + sequelize.escape(change) + ')');
    } else {
      out[field] = dateOnly(value, isDateOnly(model, field));
    }
  }
  if (update && model.getAttributes().updated_at && !('updated_at' in out)) out.updated_at = new Date();
  return out;
}
function repository(table: string, transaction?: Transaction) {
  const model = () => getModel(table);
  const queryOptions = (query: Query = {}): FindOptions => ({
    where: convertWhere(model(), query.where),
    attributes: attributes(model(), query),
    include: includes(model(), query),
    order: sort(model(), query.orderBy),
    offset: query.skip, limit: query.take, transaction,
    ...(query.lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });
  return {
    async findUnique(query: Query): Promise<any> {
      const row = await model().findOne(queryOptions(query));
      return row ? project(row.get({ plain: true }), query) : null;
    },
    async findFirst(query: Query): Promise<any> {
      const row = await model().findOne(queryOptions(query));
      return row ? project(row.get({ plain: true }), query) : null;
    },
    async findMany(query: Query = {}): Promise<any[]> {
      const rows = await model().findAll(queryOptions(query));
      return rows.map(row => project(row.get({ plain: true }), query));
    },
    async count(query: Query = {}): Promise<number> {
      return model().count({ where: convertWhere(model(), query.where), transaction });
    },
    async create(query: Query): Promise<any> {
      try {
        const row = await model().create(writeValues(model(), query.data ?? {}), { transaction });
        return project(row.get({ plain: true }), query);
      } catch (error) {
        if (error instanceof UniqueConstraintError) {
          (error as UniqueConstraintError & { code: string }).code = 'P2002';
        }
        throw error;
      }
    },
    async update(query: Query): Promise<any> {
      const [count] = await model().update(writeValues(model(), query.data ?? {}, true), {
        where: convertWhere(model(), query.where), transaction,
      });
      if (!count) throw new Error('RECORD_NOT_FOUND');
      const row = await model().findOne(queryOptions({ where: query.where, select: query.select, include: query.include }));
      return row ? project(row.get({ plain: true }), query) : null;
    },
    async updateMany(query: Query): Promise<{ count: number }> {
      const [count] = await model().update(writeValues(model(), query.data ?? {}, true), {
        where: convertWhere(model(), query.where), transaction,
      });
      return { count };
    },
    async aggregate(query: Query): Promise<{ _sum: Row }> {
      const totals: Row = {};
      for (const [field, use] of Object.entries(query._sum ?? {})) {
        if (use) {
          const value = await model().sum(field, { where: convertWhere(model(), query.where), transaction });
          totals[field] = value == null ? null : Number(value);
        }
      }
      return { _sum: totals };
    },
  };
}
const tables = [
  'addon_catalog', 'addon_order_items', 'addon_orders', 'admin_alerts',
  'assistant_preferences', 'audit_logs', 'deliveries', 'delivery_addresses',
  'guest_meal_orders', 'notification_logs', 'otp_sessions', 'plan_configs',
  'refresh_tokens', 'route_logs', 'subscription_wallets', 'subscriptions',
  'system_configs', 'tiffin_boxes', 'tiffin_events', 'tiffin_tracker',
  'users', 'wallet_transactions',
] as const;
function context(transaction?: Transaction) {
  const repos: Record<(typeof tables)[number], ReturnType<typeof repository>> = {} as any;
  for (const table of tables) repos[table] = repository(table, transaction);
  return repos;
}
const root = context();
export const database = {
  ...root,
  transaction<T>(callback: (tx: ReturnType<typeof context>) => Promise<T>): Promise<T> {
    return sequelize.transaction(async transaction => callback(context(transaction)));
  },
};
