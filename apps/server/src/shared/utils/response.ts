import { Response } from 'express';

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  error?: string;
}
export function sendResponse<T>(res: Response, statusCode: number, message: string, data?: T, error?: string): Response {
  const body: ApiResponse<T> = {
    success: statusCode < 400, statusCode, message,
    ...(data !== undefined ? { data } : {}),
    ...(error !== undefined ? { error } : {}),
  };
  return res.status(statusCode).json(body);
}
export function sendSuccess<T>(res: Response, statusCode: number, message: string, data?: T): Response {
  return sendResponse(res, statusCode, message, data);
}
export function sendError(res: Response, statusCode: number, message: string, error?: string): Response {
  return sendResponse(res, statusCode, message, undefined, error);
}
