import { Request, Response } from 'express';
import { deliveryService, getAssignedDeliveriesForDriver } from './delivery.service';

export async function generateDeliveries(req: Request, res: Response): Promise<void> {
  const { target_date, slot } = req.body;
  const result = await deliveryService.generateDeliveriesForSlot(target_date, slot);
  res.status(200).json({ success: true, data: result });
}
export async function skipMyDelivery(req: Request, res: Response): Promise<void> {
  const result = await deliveryService.skipDelivery(req.params.id as string, req.user.id);
  res.status(200).json({ success: true, data: result });
}
export async function getDeliveryDetails(req: Request, res: Response): Promise<void> {
  const resource = req.resource;
  const delivery = resource ? {
    id: resource.id, status: resource.status, delivery_date: resource.delivery_date,
    slot: resource.slot, cutoff_time: resource.cutoff_time, is_buffer_meal: resource.is_buffer_meal,
    delivered_at: resource.delivered_at, location_locked: resource.location_locked,
    driver_id: resource.driver_id, tiffin_box_id: resource.tiffin_box_id,
    delivery_notes: resource.delivery_notes, is_special_meal: resource.is_special_meal,
  } : null;
  res.status(200).json({ success: true, data: { delivery } });
}
export async function getDriverAssignedDeliveries(req: Request, res: Response): Promise<void> {
  const { date, slot } = req.query;
  const deliveries = await getAssignedDeliveriesForDriver(req.user.id, date as string, slot as 'LUNCH' | 'DINNER' | undefined);
  res.status(200).json({ success: true, data: deliveries });
}
export async function logDriverArrival(req: Request, res: Response): Promise<void> {
  await deliveryService.markArrivedOrFailed(req.params.id as string, req.user.id, 'ARRIVED_AT_LOCATION', req.body.lat, req.body.lng);
  res.status(200).json({ success: true, message: 'Arrival recorded.' });
}
export async function markDeliveryFailed(req: Request, res: Response): Promise<void> {
  const result = await deliveryService.markArrivedOrFailed(req.params.id as string, req.user.id, 'FAILED', req.body.lat, req.body.lng);
  res.status(200).json({ success: true, message: 'Delivery marked as failed.', data: result });
}
export async function markHandoverComplete(req: Request, res: Response): Promise<void> {
  const delivery = await deliveryService.markDelivered(
    req.params.id as string, req.user.id, req.body.tiffin_box_id,
    req.body.returned_tiffin_box_id ?? null, req.body.lat, req.body.lng,
  );
  res.status(200).json({ success: true, message: 'Delivery completed.', data: delivery });
}
