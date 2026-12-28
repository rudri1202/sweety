import { describe, expect, it, vi } from 'vitest';
import { createReportCache } from '../src/lib/cache.js';

function createFakeRedis() {
  const store = new Map();
  return {
    get: async (key) => store.get(key) ?? null,
    set: async (key, value) => store.set(key, value),
  };
}

describe('report cache', () => {
  it('loads a report once, and again after the user changes a reading', async () => {
    let version = 0;
    const cache = createReportCache(createFakeRedis(), async () => version);
    const load = vi.fn(async () => ({ count: 1 }));

    await cache.remember(1, 'daily:2026-10-15', load);
    expect(await cache.remember(1, 'daily:2026-10-15', load)).toEqual({ count: 1 });
    expect(load).toHaveBeenCalledTimes(1);

    version++;
    await cache.remember(1, 'daily:2026-10-15', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps users apart', async () => {
    const cache = createReportCache(createFakeRedis(), async () => 0);
    await cache.remember(1, 'daily:2026-10-15', async () => 'first');
    expect(await cache.remember(2, 'daily:2026-10-15', async () => 'second')).toBe('second');
  });

  it('does not keep a report that was loaded while a reading changed', async () => {
    let version = 0;
    const cache = createReportCache(createFakeRedis(), async () => version);
    await cache.remember(1, 'daily:2026-10-15', async () => {
      version++;
      return 'outdated';
    });
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
  });

  it('falls back to the database when Redis is down', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const down = async () => {
      throw new Error('connection refused');
    };
    const cache = createReportCache({ get: down, set: down }, async () => 0);
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
  });

  it('does not serve stale reports after a reading changes during a Redis outage', async () => {
    let version = 0;
    const client = createFakeRedis();
    const cache = createReportCache(client, async () => version);
    await cache.remember(1, 'daily:2026-10-15', async () => 'outdated');

    const get = vi.spyOn(client, 'get').mockRejectedValue(new Error('connection refused'));
    version++;
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
    get.mockRestore();

    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
  });

  it('loads directly when no Redis client is configured', async () => {
    const readVersion = vi.fn();
    const cache = createReportCache(null, readVersion);
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
    expect(readVersion).not.toHaveBeenCalled();
  });
});
