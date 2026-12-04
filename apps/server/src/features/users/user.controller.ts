import { Request, Response } from 'express';
import { userService } from './user.service';
import { AppError } from '../../shared/middlewares/error.middleware';

export async function getMyProfile(req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, data: await userService.getProfile(req.user.id) });
}
export async function getAllUsers(req: Request, res: Response): Promise<void> {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  res.status(200).json({ success: true, data: await userService.getAllUsers(page, limit, req.query.role as string | undefined) });
}
export async function createAdminUser(req: Request, res: Response): Promise<void> {
  const created = await userService.createAdminUser(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'User created successfully.', data: created });
}
export async function updateUserStatus(req: Request, res: Response): Promise<void> {
  const target = req.params.id as string;
  if (target === req.user.id && req.body.is_active === false) {
    throw new AppError(403, 'FORBIDDEN', 'Cannot disable your own admin account.');
  }
  const user = await userService.updateUserStatus(target, req.body.is_active, req.user.id);
  res.status(200).json({ success: true, message: 'User status updated.', data: user });
}
