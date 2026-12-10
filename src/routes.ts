import express, { Express } from 'express';
import { config } from './config';
import { HealthHandler } from './handler/healthHandler';
import { UrlHandler } from './handler/urlHandler';
import { errorHandler } from './middleware/errorHandler';
import { loggerMiddleware } from './middleware/logger';
import { requestIdMiddleware } from './middleware/requestId';

export function createApp(
  urlHandler: UrlHandler,
  healthHandler: HealthHandler
): Express {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(loggerMiddleware);
  app.use(express.json({ limit: config.maxBodyBytes }));

  app.get('/healthz', (req, res) => healthHandler.healthz(req, res));
  app.get('/readyz', (req, res) => healthHandler.readyz(req, res));

  const v1 = express.Router();
  v1.post('/urls', urlHandler.create);
  v1.get('/urls/:code/stats', urlHandler.stats);
  app.use('/api/v1', v1);

  app.get('/:code', urlHandler.redirect);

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
