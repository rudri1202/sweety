import { Router } from 'express';
import { parseId } from '../lib/validation.js';
import { getReport } from '../services/reports.js';
import { findPatientOf, listPatients } from '../services/users.js';

export const doctorRouter = Router();

doctorRouter.get('/patients', async (req, res) => {
  res.json({ patients: await listPatients(req.user.id) });
});

doctorRouter.get('/patients/:id/reports/:type', async (req, res) => {
  const patient = await findPatientOf(req.user.id, parseId(req.params.id));
  res.json({ patient, report: await getReport(patient.id, req.params.type, req.query.date) });
});
