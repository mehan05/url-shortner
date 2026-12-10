import { DataSource } from 'typeorm';
import { config } from '../config';
import { UrlEntity } from './schema/urlEntity';
import { UserEntity } from './schema/userEntity';

export const dataSource = new DataSource({
  type: 'postgres',
  url: config.databaseUrl,
  entities: [UserEntity, UrlEntity],
  extra: {
    max: config.dbMaxConns,
    min: config.dbMinConns,
    idleTimeoutMillis: config.dbIdleTimeoutMs,
    statement_timeout: config.dbQueryTimeoutMs,
  },
});

export async function checkDbHealth(): Promise<void> {
  if (!dataSource.isInitialized) {
    await dataSource.initialize();
  }
  await dataSource.query('SELECT 1');
}
