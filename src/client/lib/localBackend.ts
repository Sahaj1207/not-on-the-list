import { memoryStore } from '../../shared/game/memoryStore';
import {
  claimComment,
  init,
  move,
  splash,
  todayKey,
} from '../../shared/game/service';
import type { Backend } from './backend';

// Local preview only: the full game service running in the page.

/** ?date=YYYY-MM-DD replays any night in the local preview. */
const localDateKey = (): string => {
  const p = new URLSearchParams(window.location.search).get('date');
  return p && /^\d{4}-\d{2}-\d{2}$/.test(p) ? p : todayKey();
};

export const localBackend = (): Backend => {
  const store = memoryStore();
  void store.set('salt', ''); // same nights as the test scripts
  const who = { userKey: 'local', username: 'you' };
  const dateKey = localDateKey();
  const today = dateKey; // treat the previewed night as tonight
  return {
    splash: () => splash(store, dateKey, who, today),
    init: () => init(store, dateKey, who, today),
    move: async (m) => {
      const r = await move(store, dateKey, who, m, today);
      return { play: r.play, ending: r.ending, me: r.me };
    },
    comment: async () =>
      (await claimComment(store, dateKey, who.userKey))
        ? { ok: true, message: 'Local preview: comment not posted' }
        : { ok: false, message: 'Already posted' },
  };
};
