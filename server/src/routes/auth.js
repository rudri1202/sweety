import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { badRequest } from '../lib/errors.js';
import { MAX_PASSWORD_BYTES, parseEmail, parseRegistration } from '../lib/validation.js';
import { endSession, requireUser, startSession } from '../middleware/auth.js';
import { createUser, verifyLogin } from '../services/users.js';

export const authRouter = Router();

const limitAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

authRouter.post('/register', limitAttempts, async (req, res) => {
  const user = await createUser(parseRegistration(req.body));
  await startSession(res, user.id);
  res.status(201).json({ user });
});

authRouter.post('/login', limitAttempts, async (req, res) => {
  const email = parseEmail(req.body?.email);
  const password = req.body.password;
  if (typeof password !== 'string' || !password) {
    throw badRequest('Please enter your password.', 'password');
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    throw badRequest('Password must be 72 bytes or fewer.', 'password');
  }
  const user = await verifyLogin(email, password);
  await startSession(res, user.id);
  res.json({ user });
});

authRouter.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});

authRouter.get('/me', requireUser, (req, res) => res.json({ user: req.user }));
