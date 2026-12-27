import bcrypt from 'bcrypt';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { ApiError, conflict, isUniqueViolation, notFound } from '../lib/errors.js';

const BCRYPT_ROUNDS = config.isTest ? 4 : 12;
// Compared against when the email is unknown, so both failures take equally long.
const DUMMY_HASH = await bcrypt.hash('no-such-user', BCRYPT_ROUNDS);

export async function createUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [name, email, passwordHash, role],
    );
    return findUser(rows[0].id);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw conflict('An account with this email already exists.', 'email');
    }
    throw error;
  }
}

export async function verifyLogin(email, password) {
  const { rows } = await query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
  const matches = await bcrypt.compare(password, rows[0]?.password_hash ?? DUMMY_HASH);
  if (!rows[0] || !matches) throw new ApiError(401, 'Email or password is incorrect.');
  return findUser(rows[0].id);
}

/** The user as the client sees it. Never includes the password hash. */
export async function findUser(id) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role,
            CASE WHEN d.id IS NOT NULL
                 THEN json_build_object('name', d.name, 'email', d.email) END AS doctor
       FROM users u
       LEFT JOIN users d ON d.id = u.doctor_id
      WHERE u.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function assignDoctor(patientId, doctorEmail) {
  const { rowCount } = await query(
    `UPDATE users SET doctor_id = d.id
       FROM (SELECT id FROM users WHERE email = $2 AND role = 'doctor') d
      WHERE users.id = $1`,
    [patientId, doctorEmail],
  );
  if (rowCount === 0) {
    throw new ApiError(404, 'No doctor account uses this email.', 'email');
  }
  return findUser(patientId);
}

export async function removeDoctor(patientId) {
  await query('UPDATE users SET doctor_id = NULL WHERE id = $1', [patientId]);
  return findUser(patientId);
}

export async function listPatients(doctorId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, max(r.reading_date) AS "lastReadingDate"
       FROM users u
       LEFT JOIN readings r ON r.user_id = u.id
      WHERE u.doctor_id = $1
      GROUP BY u.id
      ORDER BY u.name, u.id`,
    [doctorId],
  );
  return rows;
}

export async function findPatientOf(doctorId, patientId) {
  const { rows } = await query('SELECT id, name FROM users WHERE id = $1 AND doctor_id = $2', [
    patientId,
    doctorId,
  ]);
  if (!rows[0]) throw notFound('Patient not found.');
  return rows[0];
}
