import { query } from '../db/pool.js';
import { SLOTS } from '../lib/slots.js';

/**
 * Logs a reminder for every patient with fewer than four readings on `date`.
 * Running it again for the same date refreshes the counts instead of adding rows.
 */
export async function logReminders(date) {
  const { rows } = await query(
    `INSERT INTO reminder_logs (user_id, reminder_date, readings_count)
     SELECT u.id, $1::date, count(r.id)
       FROM users u
       LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1::date
      WHERE u.role = 'patient'
      GROUP BY u.id
     HAVING count(r.id) < $2
     ON CONFLICT (user_id, reminder_date)
       DO UPDATE SET readings_count = EXCLUDED.readings_count
     RETURNING user_id AS "userId", readings_count AS "readingsCount"`,
    [date, SLOTS.length],
  );
  for (const { userId, readingsCount } of rows) {
    console.log(`Reminder: user ${userId} has ${readingsCount} of ${SLOTS.length} readings on ${date}`);
  }
  return rows;
}

export async function listReminders(userId) {
  const { rows } = await query(
    `SELECT id, reminder_date AS date, readings_count AS "readingsCount"
       FROM reminder_logs
      WHERE user_id = $1
      ORDER BY reminder_date DESC
      LIMIT 7`,
    [userId],
  );
  return rows;
}
