import { Router } from 'express';
import { config } from '../config.js';
import { isValidTimezone, todayIn } from '../lib/dates.js';
import { notFound } from '../lib/errors.js';
import { parseId, parsePagination, parseReading } from '../lib/validation.js';
import * as readings from '../services/readings.js';

export const readingsRouter = Router();

/** "Today" depends on where the patient is, so the client sends its timezone. */
function todayFor(req) {
  const timezone = req.get('X-Timezone');
  return todayIn(isValidTimezone(timezone) ? timezone : config.timezone);
}

readingsRouter.param('id', (req, res, next, value) => {
  req.readingId = parseId(value);
  next(req.readingId === null ? notFound('Reading not found.') : undefined);
});

readingsRouter.get('/', async (req, res) => {
  res.json(await readings.listReadings(req.user.id, parsePagination(req.query)));
});

readingsRouter.post('/', async (req, res) => {
  const reading = parseReading(req.body, todayFor(req));
  res.status(201).json({ reading: await readings.createReading(req.user.id, reading) });
});

readingsRouter.get('/:id', async (req, res) => {
  res.json({ reading: await readings.getReading(req.user.id, req.readingId) });
});

readingsRouter.put('/:id', async (req, res) => {
  const reading = parseReading(req.body, todayFor(req));
  res.json({ reading: await readings.updateReading(req.user.id, req.readingId, reading) });
});

readingsRouter.delete('/:id', async (req, res) => {
  await readings.deleteReading(req.user.id, req.readingId);
  res.status(204).end();
});
