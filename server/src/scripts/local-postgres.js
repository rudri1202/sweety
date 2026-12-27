// Runs a real PostgreSQL from npm, for machines without Docker or PostgreSQL.
// Data is kept in .pgdata/. Development only.
import { existsSync } from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { config } from '../config.js';

const url = new URL(config.databaseUrl);
const databaseDir = path.join(config.rootDir, '.pgdata');

const postgres = new EmbeddedPostgres({
  databaseDir,
  user: url.username,
  password: url.password,
  port: Number(url.port || 5432),
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

const isFirstRun = !existsSync(path.join(databaseDir, 'PG_VERSION'));
if (isFirstRun) await postgres.initialise();
await postgres.start();

if (isFirstRun) {
  const urls = [config.databaseUrl, process.env.TEST_DATABASE_URL].filter(Boolean);
  for (const name of new Set(urls.map((value) => new URL(value).pathname.slice(1)))) {
    await postgres.createDatabase(name);
  }
}
console.log(`PostgreSQL is running on port ${url.port || 5432}. Press Ctrl+C to stop.`);
