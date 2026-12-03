import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';

function respondError(next: NextFunction, error: unknown): void { next(error); }
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.body.role !== undefined && req.body.role !== 'CUSTOMER') {
    res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Public registration is for customers only.' });
    return;
  }
  try {
    const { phone, password, first_name, last_name } = req.body;
    const result = await authService.register(phone, password, first_name, last_name);
    res.status(201).json({ success: true, message: 'Registration successful.', data: {
      ...result, login_time: new Date().toISOString(),
    } });
  } catch (error) { respondError(next, error); }
}
export async function loginWithPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.loginWithPassword(req.body.phone, req.body.password);
    res.status(200).json({ success: true, message: 'Login successful.', data: {
      ...result, login_time: new Date().toISOString(),
    } });
  } catch (error) { respondError(next, error); }
}
export async function refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tokens = await authService.rotateRefreshToken(req.body.refresh_token);
    res.status(200).json({ success: true, message: 'Tokens refreshed successfully.', data: { tokens } });
  } catch (error) { respondError(next, error); }
}
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.logout(req.user.id, req.body.refresh_token);
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) { respondError(next, error); }
}
export async function logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.logoutAll(req.user.id);
    res.status(200).json({ success: true, message: 'Logged out from all devices successfully.' });
  } catch (error) { respondError(next, error); }
}
export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.changePassword(req.user.id, req.body.current_password, req.body.new_password);
    res.status(200).json({ success: true, message: 'Password changed. Please sign in again on all devices.' });
  } catch (error) { respondError(next, error); }
}
