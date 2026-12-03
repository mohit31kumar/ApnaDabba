import { z } from 'zod';

export const roles = ['ADMIN', 'CUSTOMER', 'DELIVERY_BOY'] as const;
export const roleSchema = z.enum(roles);
export type Role = z.infer<typeof roleSchema>;
