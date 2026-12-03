import { Request, Response } from 'express';
import { adminService } from './admin.service';
import { AppError } from '../../shared/middlewares/error.middleware';

function page(req: Request): number { return Number(req.query.page || 1); }
function limit(req: Request, fallback = 20): number { return Number(req.query.limit || fallback); }

export async function getDashboardOverview(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getDashboardStats() });
}
export async function getUsers(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getUsers(page(req), limit(req), req.query.role as string | undefined) });
}
export async function getUserById(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getUserById(req.params.id as string) });
}
export async function updateUserStatus(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  if (id === req.user.id && !req.body.is_active) throw new AppError(403, 'FORBIDDEN', 'Cannot disable your own admin account.');
  const updated = await adminService.updateUserStatus(id, req.body.is_active, req.user.id);
  res.status(200).json({ success: true, message: 'User status updated.', data: updated });
}
export async function getSubscriptions(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getSubscriptions(page(req), limit(req), req.query.status as string | undefined) });
}
export async function getSubscriptionById(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getSubscriptionById(req.params.id as string) });
}
export async function updateSubscriptionStatus(req: Request, res: Response): Promise<void> {
  const updated = await adminService.updateSubscriptionStatus(req.params.id as string, req.body.status, req.user.id);
  res.status(200).json({ success: true, message: 'Subscription status updated.', data: updated });
}
export async function getDeliveries(req: Request, res: Response): Promise<void> {
  const result = await adminService.getDeliveries(
    req.query.date as string | undefined, req.query.slot as string | undefined,
    req.query.status as string | undefined, page(req), limit(req, 50),
  );
  res.status(200).json({ success: true, data: result });
}
export async function getWalletBySubscriptionId(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getWalletBySubscriptionId(req.params.subscriptionId as string) });
}
export async function getWalletTransactions(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getWalletTransactions(req.params.subscriptionId as string, page(req), limit(req)) });
}
export async function getTiffinTracker(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getTiffinDefaulters() });
}
export async function getAlerts(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await adminService.getSystemAlerts() });
}
