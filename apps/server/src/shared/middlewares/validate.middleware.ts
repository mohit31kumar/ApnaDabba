import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

export const phone = z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian phone required');
export const password = z.string().min(8).refine(v => Buffer.byteLength(v, 'utf8') <= 72, 'Password must fit in 72 UTF-8 bytes');
export const uuid = z.string().uuid();
export const role = z.enum(['CUSTOMER', 'DELIVERY_BOY', 'ADMIN']);
export const slot = z.enum(['LUNCH', 'DINNER']);
export const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD').refine(value => {
  const day = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}, 'Invalid calendar date');
const safeName = z.string().trim().min(1).max(100).refine(v => !/[\x00-\x1f\x7f]/.test(v), 'Control characters not permitted');
const nonnegativeMoney = z.number().finite().min(0).max(1000000).refine(v => Math.abs(Math.round(v * 100) - v * 100) < 0.00001, 'Only two decimal places supported');
const positiveMoney = nonnegativeMoney.refine(v => v > 0, 'Must be greater than zero');
const intParam = (max: number) => z.coerce.number().int().min(1).max(max).optional();
const pagination = { page: intParam(100000), limit: intParam(100) };

export const schemas = {
  register: z.object({ phone, password, first_name: safeName, last_name: safeName, role: z.string().optional() }).strict(),
  login: z.object({ phone, password: z.string().min(1) }).strict(),
  refresh: z.object({ refresh_token: z.string().regex(/^[a-f0-9]{80}$/) }).strict(),
  changePassword: z.object({ current_password: z.string().min(1), new_password: password }).strict(),
  adminUser: z.object({ phone, password, role, first_name: safeName.optional(), last_name: safeName.optional() }).strict(),
  active: z.object({ is_active: z.boolean() }).strict(),
  status: z.object({ status: z.enum(['ACTIVE','BUFFER','EXPIRED','CANCELLED','ON_HOLD']) }).strict(),
  idParam: z.object({ id: uuid }).strict(),
  subscriptionIdParam: z.object({ subscriptionId: uuid }).strict(),
  userList: z.object({ ...pagination, role: role.optional() }).strict(),
  subscriptionList: z.object({ ...pagination, status: z.enum(['ACTIVE','BUFFER','EXPIRED','CANCELLED','ON_HOLD']).optional() }).strict(),
  deliveriesList: z.object({
    page: intParam(100000), limit: intParam(200),
    date: date.optional(), slot: slot.optional(),
    status: z.enum(['PENDING','DISPATCHED','DELIVERED','SKIPPED','FAILED','BLOCKED_TIFFIN_DEBT','EXPIRED_BUFFER','ON_HOLD']).optional(),
  }).strict(),
  pagination: z.object(pagination).strict(),
  deliveryByDate: z.object({ date, slot }).strict(),
  driverAssigned: z.object({ date, slot: slot.optional() }).strict(),
  generate: z.object({ target_date: date, slot }).strict(),
  coords: z.object({ lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) }).strict(),
  handover: z.object({
    tiffin_box_id: uuid, returned_tiffin_box_id: uuid.nullable().optional(),
    lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180),
  }).strict().refine(v => v.returned_tiffin_box_id !== v.tiffin_box_id, 'Returned tiffin must differ from delivered tiffin'),
  subscribe: z.object({ plan_config_id: uuid, delivery_address_id: uuid, start_date: date, end_date: date }).strict()
    .refine(v => v.start_date < v.end_date, { message: 'Start date must be before end date', path: ['end_date'] }),
  plan: z.object({
    plan_code: z.string().min(1).max(50).regex(/^[A-Z0-9_-]+$/),
    name: safeName, description: z.string().max(191).optional(),
    price_per_meal: positiveMoney, security_deposit: nonnegativeMoney,
    skip_limit: z.number().int().min(0).max(365), buffer_days: z.number().int().min(0).max(365),
  }).strict(),
};

export function validateBody(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Invalid request body.',
        details: result.error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message })) });
      return;
    }
    req.body = result.data;
    next();
  };
}
export function validateQuery(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Invalid query parameters.',
        details: result.error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message })) });
      return;
    }
    next();
  };
}
export function validateParams(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Invalid route parameters.' });
      return;
    }
    next();
  };
}
