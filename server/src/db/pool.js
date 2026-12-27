import pg from 'pg';
import { config } from '../config.js';

// Return DATE columns as plain 'YYYY-MM-DD' strings. The default (a JS Date at
// local midnight) can shift by a day when it is converted to JSON.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// An idle connection can drop when the database restarts; the pool replaces it.
pool.on('error', (error) => console.error('Idle database connection failed:', error.message));

export const query = (text, params) => pool.query(text, params);
