import { beforeEach, describe, expect, it } from 'vitest';
import { SLOTS } from '../src/lib/slots.js';
import { addReading, daysFromToday, resetDatabase, signUp, today } from './helpers.js';

let asha;
beforeEach(async () => {
  await resetDatabase();
  asha = await signUp('asha');
});

const fillDay = async (date) => {
  for (const slot of SLOTS) await addReading(asha, { slot, date }).expect(201);
};

describe('validation', () => {
  it.each([
    ['a missing value', { value: undefined }, 'Please enter a glucose value.'],
    ['an empty value', { value: '' }, 'Please enter a glucose value.'],
    ['a value of 39', { value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    ['a value of 601', { value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    ['a decimal', { value: 99.5 }, 'Value must be a whole number.'],
    ['a number sent as text', { value: '100' }, 'Value must be a whole number.'],
    ['an unknown slot', { slot: 'midnight' }, 'Please choose a time slot.'],
    ['an impossible date', { date: '2026-02-30' }, 'Please enter a valid date.'],
    ['tomorrow', { date: daysFromToday(1) }, 'Date cannot be in the future.'],
  ])('rejects %s', async (_name, change, message) => {
    const { body } = await addReading(asha, change).expect(400);
    expect(body.message).toBe(message);
  });

  it.each([40, 600])('accepts the boundary value %i', (value) => addReading(asha, { value }).expect(201));

  it('allows one reading per slot per day', async () => {
    await addReading(asha, { slot: 'after_lunch' }).expect(201);
    const { body } = await addReading(asha, { slot: 'after_lunch' }).expect(409);
    expect(body.message).toBe('You already have an After lunch reading for this date.');
    await addReading(asha, { slot: 'after_lunch', date: daysFromToday(-1) }).expect(201);
  });

  it('allows at most 4 readings per day', async () => {
    await fillDay(today());
    const { body } = await addReading(asha).expect(409);
    expect(body.message).toBe('You can add only 4 readings per day.');
  });

  it('keeps one reading when duplicates arrive together', async () => {
    const responses = await Promise.all([1, 2, 3, 4, 5].map(() => addReading(asha)));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409, 409, 409]);
  });
});

describe('editing and deleting', () => {
  it('updates a reading, also on a day that is already full', async () => {
    await fillDay(today());
    const { body } = await asha.get('/api/readings');
    const { id, date, slot } = body.readings[0];
    const updated = await asha.put(`/api/readings/${id}`).send({ date, slot, value: 222 }).expect(200);
    expect(updated.body.reading).toEqual({ id, date, slot, value: 222 });
  });

  it('cannot move a reading onto a taken slot or a full day', async () => {
    const yesterday = daysFromToday(-1);
    await addReading(asha, { slot: 'after_lunch' });
    const { body } = await addReading(asha, { slot: 'fasting' });
    const move = (change) =>
      asha.put(`/api/readings/${body.reading.id}`).send({ ...body.reading, ...change }).expect(409);

    expect((await move({ slot: 'after_lunch' })).body.message).toMatch(/already have an After lunch/);
    await fillDay(yesterday);
    expect((await move({ date: yesterday })).body.message).toBe('You can add only 4 readings per day.');
  });

  it('deletes a reading', async () => {
    const { body } = await addReading(asha);
    await asha.delete(`/api/readings/${body.reading.id}`).expect(204);
    await asha.get(`/api/readings/${body.reading.id}`).expect(404);
  });

  it("never exposes another user's readings", async () => {
    const { body } = await addReading(asha);
    const url = `/api/readings/${body.reading.id}`;
    const ravi = await signUp('ravi');

    await ravi.get(url).expect(404);
    await ravi.put(url).send({ ...body.reading, value: 300 }).expect(404);
    await ravi.delete(url).expect(404);
    expect((await ravi.get('/api/readings')).body.readings).toEqual([]);
    expect((await asha.get(url)).body.reading.value).toBe(100);
  });
});

describe('pagination', () => {
  it('returns newest days first, with slots in the order of the day', async () => {
    await addReading(asha, { slot: 'after_dinner' });
    await addReading(asha, { slot: 'fasting' });
    await addReading(asha, { slot: 'fasting', date: daysFromToday(-1) });

    const first = (await asha.get('/api/readings?page=1&limit=2').expect(200)).body;
    expect(first).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(first.readings.map((reading) => reading.slot)).toEqual(['fasting', 'after_dinner']);

    const second = (await asha.get('/api/readings?page=2&limit=2')).body;
    expect(second.readings.map((reading) => reading.date)).toEqual([daysFromToday(-1)]);
  });

  it.each(['page=0', 'page=abc', 'limit=0', 'limit=101'])('rejects %s', (params) =>
    asha.get(`/api/readings?${params}`).expect(400),
  );
});
