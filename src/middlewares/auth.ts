import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt";
import { ForbiddenError, UnauthorizedError } from "../lib/errors";
import { getUserPermissions, getUserRole } from "../services/permission.service";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string }
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {

  const headers = req.headers.authorization;

  if (!headers || !headers.startsWith('Bearer ')) {
    throw new UnauthorizedError('No token provided');
  }

  const token = headers.split(' ')[1];
  if (!token) {
    throw new UnauthorizedError('No token provided');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new UnauthorizedError('Invalid token')
  }
  
  if(payload.type !== 'access') {
    throw new UnauthorizedError('Invalid token type')
  }

  // Attach user to request context
  req.user = { id: payload.sub }
  next();
} 

export function authorize(...allowedRules: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError()

    const userRole = await getUserRole(req.user.id)

    if (!userRole) {
      throw new UnauthorizedError('No role provided')
    }

    if (!allowedRules.includes(userRole)) {
      throw new ForbiddenError('Insufficient Permissions')
    }

    next();
  }
}

export function requirePermission(...requiredPermissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    
    if (!req.user) throw new UnauthorizedError()

    const userPermissions = await getUserPermissions(req.user.id);

    const missing = requiredPermissions.filter(permission => !userPermissions.has(permission));
    if (missing.length > 0) throw new ForbiddenError();

    next()
  }
}