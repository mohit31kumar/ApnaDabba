import { Request, Response, NextFunction } from 'express';
import { UniqueConstraintError, ValidationError as SequelizeValidationError } from 'sequelize';
import { logger } from '../utils/logger';

export class AppError extends Error {
  constructor(public statusCode: number, public code: string, message: string) {
    super(message);
    this.name = 'AppError';
  }
}
const codes: Record<string, [number, string]> = {
  PHONE_ALREADY_EXISTS: [409, 'Phone number is already registered.'],
  PLAN_CODE_EXISTS: [409, 'Plan code already exists.'],
  OVERLAPPING_SUBSCRIPTION: [409, 'Subscription dates overlap with an existing subscription.'],
  INVALID_CREDENTIALS: [401, 'Invalid phone or password.'],
  PASSWORD_REUSED: [409, 'Choose a different password.'],
  ACCOUNT_DISABLED: [403, 'Account is disabled.'],
  INVALID_TOKEN: [401, 'Invalid or expired token.'],
  TOKEN_REUSED: [401, 'Refresh token was already used.'],
  TOKEN_ALREADY_REVOKED: [401, 'Refresh token has been revoked.'],
  INVALID_ADDRESS: [400, 'Invalid delivery address.'],
  INVALID_PLAN: [400, 'Invalid plan.'],
  INVALID_DATE_RANGE: [400, 'Invalid subscription date range.'],
  INVALID_DATE: [400, 'Invalid date.'],
  INVALID_STATE: [409, 'Operation is not valid for the current state.'],
  INVALID_DELIVERY_STATE: [409, 'Invalid delivery state.'],
  ALREADY_PROCESSED: [409, 'Delivery was already processed.'],
  DELIVERY_ALREADY_COMPLETED: [409, 'Delivery was already completed.'],
  DELIVERY_ALREADY_RESET: [409, 'Delivery was already reset.'],
  CANNOT_SKIP_BUFFER_MEAL: [409, 'Buffer meals cannot be skipped.'],
  CUTOFF_TIME_PASSED: [409, 'Meal cutoff time has passed.'],
  NO_SKIPS_REMAINING: [409, 'No skip balance remaining.'],
  INSUFFICIENT_BALANCE: [409, 'Insufficient wallet balance.'],
  BLOCKED_TIFFIN_DEBT: [403, 'Delivery blocked due to tiffin debt.'],
  TIFFIN_NOT_FOUND: [404, 'Tiffin box not found.'],
  RETURNED_TIFFIN_NOT_FOUND: [404, 'Returned tiffin box not found.'],
  RETURNED_TIFFIN_NOT_OWNED: [403, 'Tiffin box is not assigned to this subscription.'],
  TIFFIN_ALREADY_WITH_CUSTOMER: [409, 'Tiffin box is already with a customer.'],
  USER_NOT_FOUND: [404, 'User not found.'],
  DELIVERY_NOT_FOUND: [404, 'Delivery not found.'],
  SUBSCRIPTION_NOT_FOUND: [404, 'Subscription not found.'],
  WALLET_NOT_FOUND: [404, 'Wallet not found.'],
  RECORD_NOT_FOUND: [404, 'Record not found.'],
  FORBIDDEN: [403, 'Permission denied.'],
  DATA_INTEGRITY_ERROR: [409, 'Required associated record is missing.'],
  INVALID_PRICE_CONFIGURATION: [409, 'Invalid meal price configuration.'],
};
export function errorMiddleware(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) { next(error); return; }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ success: false, error: error.code, message: error.message });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Malformed JSON body.' });
    return;
  }
  if (typeof error === 'object' && error && 'type' in error && error.type === 'entity.too.large') {
    res.status(413).json({ success: false, error: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds size limit.' });
    return;
  }
  if (error instanceof UniqueConstraintError) {
    res.status(409).json({ success: false, error: 'CONFLICT', message: 'Record already exists.' });
    return;
  }
  if (error instanceof SequelizeValidationError) {
    res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Invalid data.' });
    return;
  }
  const code = error instanceof Error ? error.message : '';
  if (Object.prototype.hasOwnProperty.call(codes, code)) {
    const [status, message] = codes[code];
    res.status(status).json({ success: false, error: code, message });
    return;
  }
  logger.error('Unhandled API error', { requestId: res.locals.requestId, error: error instanceof Error ? error.message : 'Unknown error' });
  res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Internal server error.' });
}
