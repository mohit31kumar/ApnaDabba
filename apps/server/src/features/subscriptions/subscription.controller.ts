import { Request, Response } from 'express';
import { subscriptionService } from './subscription.service';

export async function subscribeUser(req: Request, res: Response): Promise<void> {
  const { plan_config_id, delivery_address_id, start_date, end_date } = req.body;
  const result = await subscriptionService.subscribeUser({
    userId: req.user.id,
    planConfigId: plan_config_id,
    deliveryAddressId: delivery_address_id,
    startDate: start_date,
    endDate: end_date,
  });
  res.status(201).json({ success: true, data: result });
}
export async function getActivePlans(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await subscriptionService.getAllActivePlans() });
}
export async function createPlan(req: Request, res: Response): Promise<void> {
  const plan = await subscriptionService.createPlan(req.body, req.user.id);
  res.status(201).json({ success: true, data: plan });
}
