import type { Store } from './service.ts';

/** In-memory Store for tests and the local preview. */
export const memoryStore = (): Store => {
  const kv = new Map<string, string>();
  const hashes = new Map<string, Map<string, number>>();
  const zsets = new Map<string, Map<string, number>>();
  return {
    get: async (k) => kv.get(k),
    set: async (k, v) => {
      kv.set(k, v);
    },
    incrBy: async (k, by) => {
      const v = Number(kv.get(k) ?? 0) + by;
      kv.set(k, String(v));
      return v;
    },
    hIncrBy: async (k, f, by) => {
      const h = hashes.get(k) ?? new Map<string, number>();
      const v = (h.get(f) ?? 0) + by;
      h.set(f, v);
      hashes.set(k, h);
      return v;
    },
    hGetAll: async (k) =>
      Object.fromEntries([...(hashes.get(k) ?? new Map<string, number>())].map(([f, v]) => [f, String(v)])),
    zAdd: async (k, m, s) => {
      const z = zsets.get(k) ?? new Map<string, number>();
      z.set(m, s);
      zsets.set(k, z);
    },
    zLowest: async (k, n) =>
      [...(zsets.get(k) ?? new Map<string, number>())]
        .map(([member, score]) => ({ member, score }))
        .sort((a, b) => a.score - b.score)
        .slice(0, n),
  };
};
