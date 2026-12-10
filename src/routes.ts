import cors from 'cors';
import express, { Express } from 'express';
import { config } from './config';
import { AuthHandler } from './handler/authHandler';
import { HealthHandler } from './handler/healthHandler';
import { UrlHandler } from './handler/urlHandler';
import { createAuthMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { loggerMiddleware } from './middleware/logger';
import { requestIdMiddleware } from './middleware/requestId';
import { validateRequest } from './middleware/validate';
import { loginSchema, registerSchema } from './schemas/authSchemas';
import {
  createUrlSchema,
  listUrlsQuerySchema,
  shortCodeParamSchema,
} from './schemas/urlSchemas';
import { AuthService } from './service/authService';

export function createApp(
  urlHandler: UrlHandler,
  healthHandler: HealthHandler,
  authHandler: AuthHandler,
  authService: AuthService
): Express {
  const app = express();
  const { requireAuth, optionalAuth } = createAuthMiddleware(authService);

  const allowedOrigins = config.corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );
  app.use(requestIdMiddleware);
  app.use(loggerMiddleware);
  app.use(express.json({ limit: config.maxBodyBytes }));

  app.get('/healthz', (req, res) => healthHandler.healthz(req, res));
  app.get('/readyz', (req, res) => healthHandler.readyz(req, res));

  const v1 = express.Router();

  v1.post('/auth/register', validateRequest(registerSchema), authHandler.register);
  v1.post('/auth/login', validateRequest(loginSchema), authHandler.login);
  v1.get('/auth/me', requireAuth, authHandler.me);

  v1.get(
    '/urls',
    requireAuth,
    validateRequest(listUrlsQuerySchema),
    urlHandler.list
  );
  v1.post(
    '/urls',
    optionalAuth,
    validateRequest(createUrlSchema),
    urlHandler.create
  );
  v1.get(
    '/urls/:code/stats',
    validateRequest(shortCodeParamSchema),
    urlHandler.stats
  );
  v1.delete(
    '/urls/:code',
    requireAuth,
    validateRequest(shortCodeParamSchema),
    urlHandler.remove
  );

  app.use('/api/v1', v1);

  app.get('/:code', validateRequest(shortCodeParamSchema), urlHandler.redirect);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'The requested endpoint does not exist',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
