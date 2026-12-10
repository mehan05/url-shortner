import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  appEnv: string;
  port: number;
  baseUrl: string;
  corsOrigin: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  logLevel: string;
  maxBodyBytes: number;
  shutdownTimeoutMs: number;
  databaseUrl: string;
  dbMaxConns: number;
  dbMinConns: number;
  dbIdleTimeoutMs: number;
  dbQueryTimeoutMs: number;
}

function getEnvInt(key: string, defaultValue: number): number {
  const val = process.env[key];
  if (!val) return defaultValue;
  const parsed = parseInt(val, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

export const config: Config = {
  appEnv: process.env.APP_ENV || 'development',
  port: getEnvInt('PORT', 8080),
  baseUrl: (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  jwtSecret:
    process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  logLevel: process.env.LOG_LEVEL || 'info',
  maxBodyBytes: getEnvInt('MAX_BODY_BYTES', 16384),
  shutdownTimeoutMs: getEnvInt('SHUTDOWN_TIMEOUT_MS', 10000),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgres://shortener:shortener@localhost:5432/url_shortener?sslmode=disable',
  dbMaxConns: getEnvInt('DB_MAX_CONNS', 25),
  dbMinConns: getEnvInt('DB_MIN_CONNS', 5),
  dbIdleTimeoutMs: getEnvInt('DB_IDLE_TIMEOUT_MS', 300000),
  dbQueryTimeoutMs: getEnvInt('DB_QUERY_TIMEOUT_MS', 3000),
};
