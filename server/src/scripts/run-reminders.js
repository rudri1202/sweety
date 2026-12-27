// Runs the reminder job once, right now. Handy for a demo, and needs no Redis.
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { todayIn } from '../lib/dates.js';
import { logReminders } from '../services/reminders.js';

const reminders = await logReminders(todayIn(config.timezone));
console.log(`Logged ${reminders.length} reminder(s).`);
await pool.end();
process.exit(0);
