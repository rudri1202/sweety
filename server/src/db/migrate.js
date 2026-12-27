import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { pool } from './pool.js';

export async function migrate() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await migrate();
  console.log('Database schema is up to date.');
  await pool.end();
}
