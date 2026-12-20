import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import prisma from '../config/database';


export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Access token required',
      },
    });
  }

  const token = authHeader.substring(7);
  const payload = verifyAccessToken(token);

  if (!payload) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired token',
      },
    });
  }

  req.user = payload;
  next();
}

export function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    try {
      const user = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { role: true, status: true } });
      if (!user || user.status !== 'ACTIVE') {
        return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Account is unavailable' } });
      }
      req.user.role = user.role;
      if (allowedRoles.includes(user.role)) return next();
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export const requireAdmin = requireRole('ADMIN');
export const requireInvestor = requireRole('INVESTOR');
