import { Request, Response } from 'express';
import { customerService } from './customer.service';
import { AppError } from '../../shared/middlewares/error.middleware';

export async function getDeliveryByDateSlot(req: Request, res: Response): Promise<void> {
  const { date, slot } = req.query;
  const delivery = await customerService.getDeliveryBySubscriptionDateSlot(req.user.id, date as string, slot as 'LUNCH' | 'DINNER');
  if (!delivery) throw new AppError(404, 'NOT_FOUND', 'Delivery not found.');
  res.status(200).json({ success: true, data: delivery });
}
export async function getDashboard(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await customerService.getDashboard(req.user.id) });
}
