import { Request, Response, NextFunction } from 'express';
import { database } from '../../infrastructure/database/repositories';
import { validators } from '../utils/validators';

export function requireRole(...allowedRoles: string[]) {
  if (!allowedRoles.length) throw new Error('requireRole requires at least one role');
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user?.id) {
      res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Authentication required.' });
      return;
    }
    // Exact role membership: administrative users must not inherit customer/driver actions.
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Permission denied.' });
      return;
    }
    next();
  };
}

type OwnershipModel = 'deliveries' | 'subscriptions' | 'delivery_addresses';
const ownerPaths: Record<OwnershipModel, string[]> = {
  deliveries: ['subscriptions.user_id'],
  subscriptions: ['user_id'],
  delivery_addresses: ['user_id'],
};

export function requireOwnership(model: OwnershipModel, idParam = 'id', ownerPath = 'user_id') {
  if (!ownerPaths[model].includes(ownerPath)) throw new Error('Unsupported resource ownership path');
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user?.id) {
      res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Authentication required.' });
      return;
    }
    const resourceId = req.params[idParam];
    if (typeof resourceId !== 'string' || !validators.isUUID(resourceId)) {
      res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Invalid resource ID.' });
      return;
    }
    try {
      const relation = ownerPath.includes('.') ? ownerPath.split('.')[0] : null;
      const resource = await database[model].findUnique({
        where: { id: resourceId },
        ...(relation ? { include: { [relation]: { select: { user_id: true } } } } : {}),
      });
      if (!resource) {
        res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Resource not found.' });
        return;
      }
      const owner = relation ? resource[relation]?.user_id : resource.user_id;
      if (req.user.role !== 'ADMIN' && owner !== req.user.id) {
        res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Permission denied.' });
        return;
      }
      req.resource = resource;
      next();
    } catch (error) { next(error); }
  };
}
