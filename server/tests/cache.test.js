import { describe, expect, it, vi } from 'vitest';
import { createReportCache } from '../src/lib/cache.js';

function createFakeRedis() {
  const store = new Map();
  return {
    get: async (key) => store.get(key) ?? null,
    set: async (key, value) => store.set(key, value),
    incr: async (key) => store.set(key, String(Number(store.get(key) ?? 0) + 1)),
  };
}

describe('report cache', () => {
  it('loads a report once, and again after the user changes a reading', async () => {
    const cache = createReportCache(createFakeRedis());
    const load = vi.fn(async () => ({ count: 1 }));

    await cache.remember(1, 'daily:2026-10-15', load);
    expect(await cache.remember(1, 'daily:2026-10-15', load)).toEqual({ count: 1 });
    expect(load).toHaveBeenCalledTimes(1);

    await cache.clear(1);
    await cache.remember(1, 'daily:2026-10-15', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps users apart', async () => {
    const cache = createReportCache(createFakeRedis());
    await cache.remember(1, 'daily:2026-10-15', async () => 'first');
    expect(await cache.remember(2, 'daily:2026-10-15', async () => 'second')).toBe('second');
  });

  it('does not keep a report that was loaded while a reading changed', async () => {
    const cache = createReportCache(createFakeRedis());
    await cache.remember(1, 'daily:2026-10-15', async () => {
      await cache.clear(1);
      return 'outdated';
    });
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
  });

  it('falls back to the database when Redis is down', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const down = async () => {
      throw new Error('connection refused');
    };
    const cache = createReportCache({ get: down, set: down, incr: down });
    expect(await cache.remember(1, 'daily:2026-10-15', async () => 'fresh')).toBe('fresh');
    await expect(cache.clear(1)).resolves.toBeUndefined();
  });
});
