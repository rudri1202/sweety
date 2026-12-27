import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { query } from '../src/db/pool.js';
import { app, resetDatabase, signUp } from './helpers.js';

beforeEach(resetDatabase);

const asha = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };

describe('auth', () => {
  it('registers, stores a bcrypt hash, and logs in with any email casing', async () => {
    const { body } = await request(app).post('/api/auth/register').send(asha).expect(201);
    expect(body.user).toEqual({ id: 1, name: 'Asha', email: 'asha@example.com', role: 'patient', doctor: null });

    const { rows } = await query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).toMatch(/^\$2b\$/);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: asha.password })
      .expect(200);
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly/);
  });

  it('refuses a second account with the same email', async () => {
    await request(app).post('/api/auth/register').send(asha).expect(201);
    const { body } = await request(app).post('/api/auth/register').send(asha).expect(409);
    expect(body).toEqual({ message: 'An account with this email already exists.', field: 'email' });
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await request(app).post('/api/auth/register').send(asha);
    const wrong = await request(app).post('/api/auth/login').send({ email: asha.email, password: 'nope' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'nope' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  it.each([
    [{ name: ' ' }, 'name'],
    [{ email: 'not-an-email' }, 'email'],
    [{ password: 'short' }, 'password'],
    [{ role: 'admin' }, 'role'],
  ])('rejects registration with %o', async (change, field) => {
    const { body } = await request(app).post('/api/auth/register').send({ ...asha, ...change }).expect(400);
    expect(body.field).toBe(field);
  });

  it('ends the session on logout and guards private routes', async () => {
    const agent = await signUp('asha');
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
    await request(app).get('/api/readings').set('Cookie', 'sweety_session=forged').expect(401);
  });
});
