import { redis } from '@devvit/web/server';
import type { Store } from '../../shared/game/service';

/** The game service's storage, backed by this installation's Redis. */
export const redisStore: Store = {
  get: (key) => redis.get(key),
  set: async (key, value) => {
    await redis.set(key, value);
  },
  incrBy: (key, by) => redis.incrBy(key, by),
  hIncrBy: (key, field, by) => redis.hIncrBy(key, field, by),
  hGetAll: (key) => redis.hGetAll(key),
  zAdd: async (key, member, score) => {
    await redis.zAdd(key, { member, score });
  },
  zLowest: async (key, count) => {
    const rows = await redis.zRange(key, 0, count - 1, { by: 'rank' });
    return rows.map((r) => ({ member: r.member, score: r.score }));
  },
};
