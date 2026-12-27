import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { query } from './db/pool.js';
import { requireRole, requireUser } from './middleware/auth.js';
import { handleError, handleNotFound } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { doctorRouter } from './routes/doctor.js';
import { patientRouter } from './routes/patient.js';
import { readingsRouter } from './routes/readings.js';

export function createApp() {
  const app = express();

  // Trust the Vite or nginx proxy in front of us, so rate limits see the real client IP.
  app.set('trust proxy', 'loopback, uniquelocal');
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (req, res) => {
    await query('SELECT 1');
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/doctor', requireUser, requireRole('doctor'), doctorRouter);
  app.use('/api/readings', requireUser, requireRole('patient'), readingsRouter);
  app.use('/api', requireUser, requireRole('patient'), patientRouter);

  app.use(handleNotFound);
  app.use(handleError);
  return app;
}
