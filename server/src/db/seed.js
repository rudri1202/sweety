import { config } from '../config.js';
import { redis } from '../lib/cache.js';
import { getReportRange, todayIn } from '../lib/dates.js';
import { SLOTS } from '../lib/slots.js';
import { assignDoctor, createUser } from '../services/users.js';
import { migrate } from './migrate.js';
import { pool, query } from './pool.js';

const PASSWORD = 'Demo@1234';
const DOCTOR = { name: 'Dr. Meera Nair', email: 'doctor@sweety.app', role: 'doctor' };
const PATIENTS = [
  { name: 'Asha Patel', email: 'demo@sweety.app', role: 'patient', offset: 0 },
  { name: 'Ravi Kumar', email: 'ravi@sweety.app', role: 'patient', offset: 22 },
];
const TYPICAL_VALUES = { fasting: 104, after_breakfast: 152, after_lunch: 146, after_dinner: 158 };

/** A small repeatable random generator, so every seed gives the same data. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function sampleReadings(today, offset) {
  const random = createRandom(7 + offset);
  const readings = [];
  const day = new Date(`${getReportRange('monthly', today).from}T00:00:00Z`);

  for (; day.toISOString().slice(0, 10) <= today; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    const weeklySwing = Math.sin(day.getUTCDate() / 3) * 12;
    for (const slot of SLOTS) {
      // Today is left half finished, and now and then a reading was missed.
      const isLeftOut = date === today ? SLOTS.indexOf(slot) >= 2 : random() < 0.12;
      if (isLeftOut) continue;
      const noise = (random() - 0.5) * 60;
      const value = Math.round(TYPICAL_VALUES[slot] + offset + weeklySwing + noise);
      readings.push({ date, slot, value });
    }
  }
  return readings;
}

if (config.isProduction && !process.argv.includes('--force')) {
  console.error('Refusing to seed demo accounts in production. Pass --force if you mean it.');
  process.exit(1);
}

await migrate();
// Only the demo accounts are replaced. Everything else in the database is kept.
const demoEmails = [DOCTOR, ...PATIENTS].map((user) => user.email);
await query('DELETE FROM users WHERE email = ANY($1)', [demoEmails]);

await createUser({ ...DOCTOR, password: PASSWORD });
for (const { offset, ...patient } of PATIENTS) {
  const { id } = await createUser({ ...patient, password: PASSWORD });
  await assignDoctor(id, DOCTOR.email);
  const readings = sampleReadings(todayIn(config.timezone), offset);
  await query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     SELECT $1, * FROM unnest($2::date[], $3::text[], $4::int[])`,
    [id, readings.map((r) => r.date), readings.map((r) => r.slot), readings.map((r) => r.value)],
  );
  console.log(`${patient.email}: ${readings.length} readings`);
}

console.log(`Seeded. Log in as ${PATIENTS[0].email} or ${DOCTOR.email}, password ${PASSWORD}`);
redis?.disconnect();
await pool.end();
