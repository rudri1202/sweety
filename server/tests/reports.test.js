import { beforeEach, describe, expect, it } from 'vitest';
import { query } from '../src/db/pool.js';
import { logReminders } from '../src/services/reminders.js';
import { addReading, daysFromToday, resetDatabase, signUp, today } from './helpers.js';

beforeEach(resetDatabase);

const getReport = async (agent, type, date) =>
  (await agent.get(`/api/reports/${type}?date=${date}`).expect(200)).body.report;

describe('reports', () => {
  it('covers the right dates and rounds the average to 1 decimal', async () => {
    const asha = await signUp('asha');
    await addReading(asha, { date: '2025-09-01', value: 80 });
    await addReading(asha, { date: '2025-09-30', value: 81 });
    await addReading(asha, { date: '2025-10-01', value: 100 });
    await addReading(asha, { date: '2025-10-15', slot: 'after_lunch', value: 200 });
    await addReading(asha, { date: '2025-10-15', slot: 'fasting', value: 101 });
    await addReading(asha, { date: '2025-10-16', value: 600 });

    expect(await getReport(asha, 'daily', '2025-10-15')).toMatchObject({
      highest: 200, lowest: 101, average: 150.5, count: 2,
      readings: [{ slot: 'fasting', value: 101 }, { slot: 'after_lunch', value: 200 }],
    });
    expect(await getReport(asha, 'month-to-date', '2025-10-15')).toMatchObject({
      from: '2025-10-01', to: '2025-10-15', highest: 200, lowest: 100, average: 133.7, count: 3,
    });
    expect(await getReport(asha, 'monthly', '2025-10-15')).toMatchObject({
      from: '2025-09-01', to: '2025-09-30', highest: 81, lowest: 80, average: 80.5, count: 2,
    });
  });

  it('returns an empty report when there are no readings', async () => {
    const asha = await signUp('asha');
    expect(await getReport(asha, 'daily', '2025-10-15')).toMatchObject({
      count: 0, highest: null, lowest: null, average: null, readings: [],
    });
  });

  it('rejects an unknown type and a bad date', async () => {
    const asha = await signUp('asha');
    await asha.get('/api/reports/yearly?date=2025-10-15').expect(404);
    await asha.get('/api/reports/constructor?date=2025-10-15').expect(404);
    await asha.get('/api/reports/daily').expect(400);
  });

  it('increments the report revision when a reading is added, edited or deleted', async () => {
    const asha = await signUp('asha');
    const revision = async () => {
      const { rows } = await query('SELECT report_version FROM users WHERE id = 1');
      return Number(rows[0].report_version);
    };

    expect(await revision()).toBe(0);
    const { body } = await addReading(asha).expect(201);
    expect(await revision()).toBe(1);
    await asha.put(`/api/readings/${body.reading.id}`)
      .send({ date: today(), slot: 'fasting', value: 140 }).expect(200);
    expect(await revision()).toBe(2);
    await asha.delete(`/api/readings/${body.reading.id}`).expect(204);
    expect(await revision()).toBe(3);
  });
});

describe('doctor access', () => {
  it('lasts only while the patient shares with that doctor', async () => {
    const asha = await signUp('asha');
    const meera = await signUp('meera', 'doctor');
    const otherDoctor = await signUp('omar', 'doctor');
    await addReading(asha, { value: 120 });
    const url = `/api/doctor/patients/1/reports/daily?date=${today()}`;

    await meera.get(url).expect(404);
    await asha.put('/api/my-doctor').send({ email: 'meera@example.com' }).expect(200);

    expect((await meera.get('/api/doctor/patients')).body.patients).toMatchObject([
      { name: 'asha', lastReadingDate: today() },
    ]);
    expect((await meera.get(url).expect(200)).body.report.average).toBe(120);
    await otherDoctor.get(url).expect(404);

    await asha.delete('/api/my-doctor').expect(200);
    await meera.get(url).expect(404);
  });

  it('keeps the two roles apart', async () => {
    const asha = await signUp('asha');
    const meera = await signUp('meera', 'doctor');
    await asha.get('/api/doctor/patients').expect(403);
    await meera.get('/api/readings').expect(403);
    await meera.get(`/api/reports/daily?date=${today()}`).expect(403);
    // A patient is not a doctor, even when their email exists.
    await signUp('ravi');
    await asha.put('/api/my-doctor').send({ email: 'ravi@example.com' }).expect(404);
  });
});

it('logs one reminder per patient with fewer than 4 readings', async () => {
  const asha = await signUp('asha');
  const ravi = await signUp('ravi');
  await signUp('meera', 'doctor');
  for (const slot of ['fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    await addReading(ravi, { slot });
  }
  await addReading(asha);
  await addReading(asha, { date: daysFromToday(-1), slot: 'after_lunch' });

  expect(await logReminders(today())).toEqual([{ userId: 1, readingsCount: 1 }]);
  await logReminders(today());
  expect((await query('SELECT count(*)::int AS total FROM reminder_logs')).rows[0].total).toBe(1);
  expect((await asha.get('/api/reminders')).body.reminders).toMatchObject([{ date: today(), readingsCount: 1 }]);
});

it('refreshes an existing reminder when the patient completes the day', async () => {
  const asha = await signUp('asha');
  await addReading(asha).expect(201);
  expect(await logReminders(today())).toEqual([{ userId: 1, readingsCount: 1 }]);

  for (const slot of ['after_breakfast', 'after_lunch', 'after_dinner']) {
    await addReading(asha, { slot }).expect(201);
  }

  expect(await logReminders(today())).toEqual([]);
  const { body } = await asha.get('/api/reminders').expect(200);
  expect(body.reminders).toHaveLength(1);
  expect(body.reminders[0]).toMatchObject({ date: today(), readingsCount: 4 });
});
