import { Queue, Worker } from 'bullmq';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { redis as cacheConnection } from './lib/cache.js';
import { todayIn } from './lib/dates.js';
import { logReminders } from './services/reminders.js';

if (!config.redisUrl) {
  console.error('The reminder worker needs Redis. Set REDIS_URL in .env and try again.');
  process.exit(1);
}

const QUEUE = 'reminders';
// BullMQ requires maxRetriesPerRequest to be null for its blocking commands.
const connection = { url: config.redisUrl, maxRetriesPerRequest: null };

const queue = new Queue(QUEUE, { connection });
// Upserting means a restart updates the schedule instead of adding a second one.
await queue.upsertJobScheduler(
  'daily-reminder',
  { pattern: config.reminderCron, tz: config.timezone },
  { name: 'log-reminders', opts: { attempts: 3, backoff: { type: 'exponential', delay: 5000 } } },
);

const worker = new Worker(QUEUE, () => logReminders(todayIn(config.timezone)), { connection });
worker.on('completed', (job, result) => console.log(`Logged ${result.length} reminder(s).`));
worker.on('failed', (job, error) => console.error('Reminder job failed:', error.message));
worker.on('error', (error) => console.error('Reminder worker error:', error.message));

console.log(`Reminder worker ready. Schedule: ${config.reminderCron} (${config.timezone})`);

async function shutdown() {
  await worker.close();
  await queue.close();
  cacheConnection?.disconnect();
  await pool.end();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
