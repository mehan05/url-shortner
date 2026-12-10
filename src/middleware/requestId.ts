import { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incoming = req.header('X-Request-ID');
  const id = incoming && incoming.trim() ? incoming.trim() : crypto.randomUUID();
  res.locals.requestId = id;
  res.setHeader('X-Request-ID', id);
  next();
}
