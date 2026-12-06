import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/appError';
import type { Role } from '../utils/roles';

export const auth = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header) {
      throw new AppError(401, 'Unauthorized: token missing');
    }

    const token = header.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      throw new AppError(401, 'Unauthorized: token missing');
    }

    let decoded: { id: number; role: Role };
    try {
      decoded = jwt.verify(token, env.jwtSecret) as { id: number; role: Role };
    } catch {
      throw new AppError(401, 'Unauthorized: invalid or expired token');
    }
    
    if (roles.length && !roles.includes(decoded.role)) {
      throw new AppError(403, 'Forbidden: insufficient permissions');
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  };
};