import { NextFunction, Request, Response } from 'express';

export function loggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const logEntry = {
      level: res.statusCode >= 500 ? 'error' : 'info',
      time: new Date().toISOString(),
      request_id: res.locals.requestId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration_ms: Number(durationMs.toFixed(2)),
      ip: req.ip,
    };
    console.log(JSON.stringify(logEntry));
  });

  next();
}
