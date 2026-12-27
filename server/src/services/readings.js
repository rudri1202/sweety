import { query } from '../db/pool.js';
import { reportCache } from '../lib/cache.js';
import { conflict, isUniqueViolation, notFound } from '../lib/errors.js';
import { SLOTS, SLOT_LABELS } from '../lib/slots.js';

const COLUMNS = 'id, reading_date AS date, slot, value';
const SLOT_ORDER = `array_position(ARRAY['${SLOTS.join("','")}'], slot)`;

const readingNotFound = () => notFound('Reading not found.');

function slotTakenError(slot) {
  const label = SLOT_LABELS[slot];
  const article = label.startsWith('A') ? 'an' : 'a';
  return conflict(`You already have ${article} ${label} reading for this date.`, 'slot');
}

/** `ignoreId` is the reading being edited, which must not count against itself. */
async function assertSlotIsFree(userId, { date, slot }, ignoreId = null) {
  const { rows } = await query(
    `SELECT slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3`,
    [userId, date, ignoreId],
  );
  if (rows.length >= SLOTS.length) {
    throw conflict('You can add only 4 readings per day.', 'date');
  }
  if (rows.some((row) => row.slot === slot)) throw slotTakenError(slot);
}

/** The unique constraint catches a duplicate that slips in after the check above. */
async function write(sql, params, slot) {
  try {
    const { rows } = await query(sql, params);
    return rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) throw slotTakenError(slot);
    throw error;
  }
}

export async function listReadings(userId, { page, limit }) {
  const [{ rows }, count] = await Promise.all([
    query(
      `SELECT ${COLUMNS} FROM readings
        WHERE user_id = $1
        ORDER BY reading_date DESC, ${SLOT_ORDER}
        LIMIT $2 OFFSET $3`,
      [userId, limit, (page - 1) * limit],
    ),
    query('SELECT count(*)::int AS total FROM readings WHERE user_id = $1', [userId]),
  ]);
  const { total } = count.rows[0];
  return { readings: rows, page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function listReadingsBetween(userId, { from, to }) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
      ORDER BY reading_date, ${SLOT_ORDER}`,
    [userId, from, to],
  );
  return rows;
}

export async function getReading(userId, id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  if (!rows[0]) throw readingNotFound();
  return rows[0];
}

export async function createReading(userId, reading) {
  await assertSlotIsFree(userId, reading);
  const created = await write(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [userId, reading.date, reading.slot, reading.value],
    reading.slot,
  );
  await reportCache.clear(userId);
  return created;
}

export async function updateReading(userId, id, reading) {
  await getReading(userId, id);
  await assertSlotIsFree(userId, reading, id);
  const updated = await write(
    `UPDATE readings
        SET reading_date = $3, slot = $4, value = $5, updated_at = now()
      WHERE id = $1 AND user_id = $2
      RETURNING ${COLUMNS}`,
    [id, userId, reading.date, reading.slot, reading.value],
    reading.slot,
  );
  if (!updated) throw readingNotFound();
  await reportCache.clear(userId);
  return updated;
}

export async function deleteReading(userId, id) {
  const { rowCount } = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    id,
    userId,
  ]);
  if (rowCount === 0) throw readingNotFound();
  await reportCache.clear(userId);
}
