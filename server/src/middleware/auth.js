import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { ApiError } from '../lib/errors.js';
import { findUser } from '../services/users.js';

const COOKIE = 'sweety_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

// httpOnly keeps the token away from scripts; SameSite stops other sites using it.
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.clientOrigin.startsWith('https://'),
};

export function startSession(res, userId) {
  const token = jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    expiresIn: MAX_AGE_SECONDS,
  });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE_SECONDS * 1000 });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

function readUserId(token) {
  try {
    return Number(jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub);
  } catch {
    return null;
  }
}

export async function requireUser(req, res, next) {
  const userId = readUserId(req.cookies[COOKIE]);
  req.user = userId && (await findUser(userId));
  if (!req.user) throw new ApiError(401, 'Please log in to continue.');
  next();
}

export const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) throw new ApiError(403, `Only a ${role} account can do this.`);
  next();
};
