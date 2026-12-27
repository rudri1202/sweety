import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { redis } from './lib/cache.js';

const server = createApp().listen(config.port, (error) => {
  if (error) throw error;
  console.log(`Sweety API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(async () => {
    redis?.disconnect();
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
