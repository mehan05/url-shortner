import { NextFunction, Request, Response } from 'express';
import { Errors } from '../domain/errors';
import { AuthPayload } from '../domain/user';
import { AuthService } from '../service/authService';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function createAuthMiddleware(authService: AuthService) {
  function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    const token = extractBearerToken(req);
    if (!token) {
      next(Errors.unauthorized());
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  }

  function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
    const token = extractBearerToken(req);
    if (!token) {
      next();
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  }

  return { requireAuth, optionalAuth };
}
