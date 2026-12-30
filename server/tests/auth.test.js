import request from 'supertest';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it } from 'vitest';
import { config } from '../src/config.js';
import { query } from '../src/db/pool.js';
import { app, resetDatabase, signUp } from './helpers.js';

beforeEach(resetDatabase);

const asha = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };
const sessionCookie = (response) => response.headers['set-cookie'][0].split(';')[0];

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

  it('enforces the same bcrypt byte limit when registering and logging in', async () => {
    const password = 'a'.repeat(72);
    await request(app).post('/api/auth/register').send({ ...asha, password }).expect(201);
    await request(app).post('/api/auth/login').send({ email: asha.email, password }).expect(200);
    const oversized = await request(app).post('/api/auth/login')
      .send({ email: asha.email, password: password + 'x' }).expect(400);
    expect(oversized.body.field).toBe('password');

    const unicode = await request(app).post('/api/auth/register')
      .send({ ...asha, email: 'unicode@example.com', password: '\u00e9'.repeat(37) }).expect(400);
    expect(unicode.body.field).toBe('password');
  });

  it('rejects registration bodies that are not objects', async () => {
    await request(app).post('/api/auth/register').send([]).expect(400);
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

  it('rejects a copied cookie after logout without revoking another login', async () => {
    const first = await request(app).post('/api/auth/register').send(asha).expect(201);
    const firstCookie = sessionCookie(first);
    const second = await request(app).post('/api/auth/login')
      .send({ email: asha.email, password: asha.password }).expect(200);
    const secondCookie = sessionCookie(second);
    expect(firstCookie).not.toBe(secondCookie);

    await request(app).get('/api/auth/me').set('Cookie', firstCookie).expect(200);
    await request(app).post('/api/auth/logout').set('Cookie', firstCookie).expect(204);
    await request(app).get('/api/auth/me').set('Cookie', firstCookie).expect(401);
    await request(app).get('/api/readings').set('Cookie', firstCookie).expect(401);
    await request(app).get('/api/auth/me').set('Cookie', secondCookie).expect(200);

    const fresh = await request(app).post('/api/auth/login')
      .send({ email: asha.email, password: asha.password }).expect(200);
    await request(app).get('/api/auth/me').set('Cookie', sessionCookie(fresh)).expect(200);
  });

  it('rejects an expired server-side session', async () => {
    const login = await request(app).post('/api/auth/register').send(asha).expect(201);
    await query("UPDATE auth_sessions SET expires_at = now() - interval '1 second'");
    await request(app).get('/api/auth/me').set('Cookie', sessionCookie(login)).expect(401);
    await request(app).post('/api/auth/login')
      .send({ email: asha.email, password: asha.password }).expect(200);
    expect((await query('SELECT count(*)::int AS total FROM auth_sessions')).rows[0].total).toBe(1);
  });

  it('rejects an expired JWT even while its database session is active', async () => {
    const login = await request(app).post('/api/auth/register').send(asha).expect(201);
    const token = sessionCookie(login).slice('sweety_session='.length);
    const expired = jwt.sign({}, config.jwtSecret, {
      subject: '1', jwtid: jwt.decode(token).jti,
      issuer: 'sweety', audience: 'sweety-client', expiresIn: -1,
    });
    await request(app).get('/api/auth/me').set('Cookie', `sweety_session=${expired}`).expect(401);
  });

  it('rejects a tampered cookie for an otherwise active session', async () => {
    const login = await request(app).post('/api/auth/register').send(asha).expect(201);
    const token = sessionCookie(login).slice('sweety_session='.length);
    const parts = token.split('.');
    parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
    await request(app).get('/api/auth/me').set('Cookie', `sweety_session=${parts.join('.')}`).expect(401);
  });

  it('removes sessions when the account is deleted', async () => {
    const login = await request(app).post('/api/auth/register').send(asha).expect(201);
    await query('DELETE FROM users WHERE id = 1');
    expect((await query('SELECT count(*)::int AS total FROM auth_sessions')).rows[0].total).toBe(0);
    await request(app).get('/api/auth/me').set('Cookie', sessionCookie(login)).expect(401);
  });

  it.each([
    { subject: '1', jwtid: randomUUID(), expiresIn: -1 },
    { subject: 'not-an-id', jwtid: randomUUID(), expiresIn: '1h' },
    { subject: '1', jwtid: 'not-a-uuid', expiresIn: '1h' },
    { subject: '1', jwtid: randomUUID(), expiresIn: '1h' },
    { subject: '1', expiresIn: '1h' },
    { subject: '1', jwtid: randomUUID(), expiresIn: '1h', issuer: 'another-app' },
    { subject: '1', jwtid: randomUUID(), expiresIn: '1h', audience: 'another-client' },
  ])('rejects an invalid or unregistered session %o', async (options) => {
    const token = jwt.sign({}, config.jwtSecret, { issuer: 'sweety', audience: 'sweety-client', ...options });
    await request(app).get('/api/auth/me').set('Cookie', `sweety_session=${token}`).expect(401);
  });

  it('keeps logout idempotent with a missing, invalid or already revoked cookie', async () => {
    await request(app).post('/api/auth/logout').expect(204);
    await request(app).post('/api/auth/logout').set('Cookie', 'sweety_session=forged').expect(204);
    const login = await request(app).post('/api/auth/register').send(asha).expect(201);
    const cookie = sessionCookie(login);
    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(204);
  });
});
