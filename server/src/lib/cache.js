import { Redis } from 'ioredis';
import { config } from '../config.js';

const TTL_SECONDS = 600;

/**
 * Caches reports per user. Every user has a version number that is part of the
 * key, and changing a reading bumps it. All of that user's cached reports become
 * unreachable at once, and a slow request can never write an outdated report
 * back under the new version. Old entries expire on their own.
 *
 * Redis is an optimisation here, so any failure falls back to the database.
 */
export function createReportCache(client) {
  const versionKey = (userId) => `report-version:${userId}`;

  return {
    async remember(userId, name, load) {
      if (!client) return load();

      let key;
      try {
        const version = (await client.get(versionKey(userId))) ?? 0;
        key = `report:${userId}:${version}:${name}`;
        const cached = await client.get(key);
        if (cached) return JSON.parse(cached);
      } catch (error) {
        console.warn('Report cache unavailable:', error.message);
        return load();
      }

      const report = await load();
      try {
        await client.set(key, JSON.stringify(report), 'EX', TTL_SECONDS);
      } catch (error) {
        console.warn('Could not cache report:', error.message);
      }
      return report;
    },

    async clear(userId) {
      if (!client) return;
      try {
        await client.incr(versionKey(userId));
      } catch (error) {
        console.warn('Could not clear report cache:', error.message);
      }
    },
  };
}

function connect() {
  if (!config.redisUrl) return null;
  // Fail fast instead of holding up a request while Redis is down.
  const client = new Redis(config.redisUrl, {
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
  });
  client.on('error', (error) => console.warn('Redis error:', error.message));
  return client;
}

export const redis = connect();
export const reportCache = createReportCache(redis);
