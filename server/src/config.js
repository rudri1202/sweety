import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(rootDir, '.env'), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env first.`);
  }
  return value;
}

const env = process.env.NODE_ENV ?? 'development';

export const config = {
  env,
  rootDir,
  isProduction: env === 'production',
  isTest: env === 'test',
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: required('JWT_SECRET'),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  timezone: process.env.APP_TIMEZONE ?? 'Asia/Kolkata',
  databaseUrl: required('DATABASE_URL'),
  redisUrl: process.env.REDIS_URL || null,
  reminderCron: process.env.REMINDER_CRON ?? '0 21 * * *',
};
