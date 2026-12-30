import { badRequest } from './errors.js';
import { isValidDate } from './dates.js';
import { SLOTS } from './slots.js';

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
export const MAX_PASSWORD_BYTES = 72;
const MAX_ID = 2_147_483_647;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

export function parseEmail(value) {
  const email = text(value).toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw badRequest('Please enter a valid email address.', 'email');
  }
  return email;
}

export function parseRegistration(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Please provide valid registration details.');
  }
  const name = text(body.name);
  if (!name) throw badRequest('Please enter your name.', 'name');
  if (name.length > 100) throw badRequest('Name must be 100 characters or fewer.', 'name');

  const email = parseEmail(body.email);

  const { password, role = 'patient' } = body;
  if (typeof password !== 'string' || password.length < 8) {
    throw badRequest('Password must be at least 8 characters.', 'password');
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    throw badRequest('Password must be 72 bytes or fewer.', 'password');
  }
  if (!['patient', 'doctor'].includes(role)) {
    throw badRequest('Please choose patient or doctor.', 'role');
  }
  return { name, email, password, role };
}

/** Checks a reading on its own. Rules that need the database live in the readings service. */
export function parseReading(body = {}, today) {
  const { date, slot, value } = body;

  if (value === undefined || value === null || value === '') {
    throw badRequest('Please enter a glucose value.', 'value');
  }
  if (!Number.isInteger(value)) {
    throw badRequest('Value must be a whole number.', 'value');
  }
  if (value < MIN_VALUE || value > MAX_VALUE) {
    throw badRequest(`Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`, 'value');
  }
  if (!SLOTS.includes(slot)) throw badRequest('Please choose a time slot.', 'slot');
  if (!isValidDate(date)) throw badRequest('Please enter a valid date.', 'date');
  if (date > today) throw badRequest('Date cannot be in the future.', 'date');

  return { date, slot, value };
}

export function parsePagination({ page = '1', limit = '20' }) {
  const isPositive = (value) => /^\d{1,6}$/.test(value) && Number(value) > 0;
  if (!isPositive(page)) throw badRequest('page must be a positive whole number.');
  if (!isPositive(limit) || Number(limit) > 100) {
    throw badRequest('limit must be a whole number between 1 and 100.');
  }
  return { page: Number(page), limit: Number(limit) };
}

/** Returns the id as a number, or null when it cannot match any row. */
export function parseId(value) {
  const id = Number(value);
  return /^\d+$/.test(value) && id <= MAX_ID ? id : null;
}
