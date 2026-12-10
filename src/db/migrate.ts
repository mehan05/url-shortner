import fs from 'fs';
import path from 'path';
import { dataSource } from './pool';

async function runMigrations() {
  const migrationsDir = path.resolve(__dirname, '../../migrations');
  const upFile = path.join(migrationsDir, '000001_create_urls_table.up.sql');
  const sql = fs.readFileSync(upFile, 'utf-8');

  console.log('Running database migrations...');
  await dataSource.initialize();
  await dataSource.query(sql);
  console.log('Migrations completed successfully.');
}

runMigrations()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });
