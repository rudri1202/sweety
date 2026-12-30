import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { ApiError } from '../lib/errors.js';
import { findUser } from '../services/users.js';

const COOKIE = 'sweety_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const ISSUER = 'sweety';
const AUDIENCE = 'sweety-client';

// httpOnly keeps the token away from scripts; SameSite stops other sites using it.
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.clientOrigin.startsWith('https://'),
};

export async function startSession(res, userId) {
  const sessionId = randomUUID();
  const token = jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    jwtid: sessionId,
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: MAX_AGE_SECONDS,
  });
  await query('DELETE FROM auth_sessions WHERE expires_at <= now()');
  await query(
    'INSERT INTO auth_sessions (id, user_id, expires_at) VALUES ($1, $2, $3)',
    [sessionId, userId, new Date(Date.now() + MAX_AGE_SECONDS * 1000)],
  );
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE_SECONDS * 1000 });
}

export async function endSession(req, res) {
  const session = readSession(req.cookies[COOKIE]);
  if (session) {
    await query('DELETE FROM auth_sessions WHERE id = $1 AND user_id = $2', [session.id, session.userId]);
  }
  res.clearCookie(COOKIE, cookieOptions);
}

function readSession(token) {
  try {
    const payload = jwt.verify(token, config.jwtSecret, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    const userId = Number(payload.sub);
    if (typeof payload.sub !== 'string' || !/^[1-9]\d*$/.test(payload.sub)
      || !Number.isSafeInteger(userId) || userId > 2_147_483_647
      || typeof payload.jti !== 'string'
      || !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(payload.jti)) return null;
    return { id: payload.jti, userId };
  } catch {
    return null;
  }
}

export async function requireUser(req, res, next) {
  const session = readSession(req.cookies[COOKIE]);
  if (!session) throw new ApiError(401, 'Please log in to continue.');
  const { rows } = await query(
    'SELECT user_id FROM auth_sessions WHERE id = $1 AND user_id = $2 AND expires_at > now()',
    [session.id, session.userId],
  );
  req.user = rows[0] && (await findUser(session.userId));
  if (!req.user) throw new ApiError(401, 'Please log in to continue.');
  next();
}

export const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) throw new ApiError(403, `Only a ${role} account can do this.`);
  next();
};
