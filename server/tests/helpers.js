import request from 'supertest';
import { createApp } from '../src/app.js';
import { query } from '../src/db/pool.js';
import { todayIn } from '../src/lib/dates.js';

export const app = createApp();
export const TIMEZONE = 'Asia/Kolkata';
export const today = () => todayIn(TIMEZONE);

export function daysFromToday(days) {
  const date = new Date(`${today()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const resetDatabase = () => query('TRUNCATE users RESTART IDENTITY CASCADE');

/** Registers a user and returns an agent that keeps their session cookie. */
export async function signUp(name, role = 'patient') {
  const agent = request.agent(app).set('X-Timezone', TIMEZONE);
  const email = `${name}@example.com`;
  await agent.post('/api/auth/register').send({ name, email, password: 'password123', role }).expect(201);
  return agent;
}

export const addReading = (agent, reading) =>
  agent.post('/api/readings').send({ date: today(), slot: 'fasting', value: 100, ...reading });
