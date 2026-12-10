import { config } from './config';
import { dataSource } from './db/pool';
import { HealthHandler } from './handler/healthHandler';
import { UrlHandler } from './handler/urlHandler';
import { PostgresUrlRepository } from './repository/urlRepository';
import { createApp } from './routes';
import { UrlService } from './service/urlService';

const urlRepo = new PostgresUrlRepository(dataSource);
const urlService = new UrlService(urlRepo, config.baseUrl);
const urlHandler = new UrlHandler(urlService);
const healthHandler = new HealthHandler();

const app = createApp(urlHandler, healthHandler);

async function start() {
  await dataSource.initialize();

  const server = app.listen(config.port, () => {
    console.log(
      JSON.stringify({
        level: 'info',
        msg: `URL shortener listening on port ${config.port}`,
        env: config.appEnv,
        time: new Date().toISOString(),
      })
    );
  });

  function shutdown(signal: string) {
    console.log(
      JSON.stringify({
        level: 'info',
        msg: `Received ${signal}, shutting down gracefully...`,
        time: new Date().toISOString(),
      })
    );

    const forceTimer = setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, config.shutdownTimeoutMs);

    server.close(async () => {
      clearTimeout(forceTimer);
      if (dataSource.isInitialized) {
        await dataSource.destroy();
      }
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
