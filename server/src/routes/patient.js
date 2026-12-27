import { Router } from 'express';
import { parseEmail } from '../lib/validation.js';
import { listReminders } from '../services/reminders.js';
import { getReport } from '../services/reports.js';
import { assignDoctor, removeDoctor } from '../services/users.js';

export const patientRouter = Router();

patientRouter.get('/reports/:type', async (req, res) => {
  res.json({ report: await getReport(req.user.id, req.params.type, req.query.date) });
});

patientRouter.get('/reminders', async (req, res) => {
  res.json({ reminders: await listReminders(req.user.id) });
});

patientRouter.put('/my-doctor', async (req, res) => {
  res.json({ user: await assignDoctor(req.user.id, parseEmail(req.body?.email)) });
});

patientRouter.delete('/my-doctor', async (req, res) => {
  res.json({ user: await removeDoctor(req.user.id) });
});
