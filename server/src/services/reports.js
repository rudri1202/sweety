import { reportCache } from '../lib/cache.js';
import { getReportRange, isReportType, isValidDate } from '../lib/dates.js';
import { badRequest, notFound } from '../lib/errors.js';
import { listReadingsBetween } from './readings.js';

export function summarise(readings) {
  if (readings.length === 0) return { count: 0, highest: null, lowest: null, average: null };
  const values = readings.map((reading) => reading.value);
  const sum = values.reduce((total, value) => total + value, 0);
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    // Scaling before dividing keeps halves exact, e.g. 100.25 rounds to 100.3.
    average: Math.round((sum * 10) / values.length) / 10,
  };
}

export async function getReport(userId, type, date) {
  if (!isReportType(type)) throw notFound('Unknown report type.');
  if (!isValidDate(date)) throw badRequest('Please choose a valid date.', 'date');

  return reportCache.remember(userId, `${type}:${date}`, async () => {
    const range = getReportRange(type, date);
    // At most four readings a day, so a whole month is only ~120 rows.
    const readings = await listReadingsBetween(userId, range);
    return { type, date, ...range, ...summarise(readings), readings };
  });
}
