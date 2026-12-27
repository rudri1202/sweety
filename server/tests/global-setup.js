// Runs once, before the tests: checks the test database is safe to use and creates its tables.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

export default async function setup() {
  dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env'), quiet: true });
  const { DATABASE_URL, TEST_DATABASE_URL } = process.env;
  if (!TEST_DATABASE_URL || TEST_DATABASE_URL === DATABASE_URL) {
    throw new Error('Set TEST_DATABASE_URL to its own database. The tests delete all data in it.');
  }

  const client = new pg.Client({ connectionString: TEST_DATABASE_URL });
  try {
    await client.connect();
  } catch (cause) {
    throw new Error('Could not reach the test database. Is PostgreSQL running?', { cause });
  }
  await client.query(await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
  await client.end();
}
