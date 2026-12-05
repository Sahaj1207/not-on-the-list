import type {
  DayMark,
  Ending,
  InitResponse,
  LeaderRow,
  Me,
  MoveRequest,
  MoveResponse,
  NightInfo,
  NightStats,
  PublicPlay,
  SplashResponse,
} from '../api.ts';
import {
  buildExam,
  dateKeyOf,
  LINE_LENGTH,
  nightFor,
  puzzleNumber,
  tierFor,
  type Night,
} from './daily.ts';
import {
  currentGuest,
  initialPlay,
  playReducer,
  resultGrid,
  score,
  type PlayState,
} from './play.ts';
import { hintsFor } from './hints.ts';
import { seeded } from './random.ts';
import { describeRule } from './rules.ts';

// The game service. It holds the secret, applies moves and keeps scores.
// It only talks to a small Store, so the Devvit server runs it on Redis and
// the local preview runs it in memory, with identical behaviour.

export type Store = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  /** Atomic add; returns the new value. Used to claim one-time actions. */
  incrBy(key: string, by: number): Promise<number>;
  hIncrBy(key: string, field: string, by: number): Promise<number>;
  hGetAll(key: string): Promise<Record<string, string>>;
  zAdd(key: string, member: string, score: number): Promise<void>;
  /** Lowest scores first. */
  zLowest(
    key: string,
    count: number
  ): Promise<{ member: string; score: number }[]>;
};

const BUSTED_BUCKET = 'busted';

// ---------------------------------------------------------------------------
// Nights
// ---------------------------------------------------------------------------

const nightCache = new Map<string, Night>();
export const getNight = (dateKey: string, salt = ''): Night => {
  const cacheKey = `${salt}|${dateKey}`;
  let n = nightCache.get(cacheKey);
  if (!n) {
    n = nightFor(dateKey, salt);
    nightCache.set(cacheKey, n);
  }
  return n;
};

const randomSalt = (): string =>
  Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 2 ** 32).toString(36)
  ).join('');

/** This community's secret salt, created on first use. */
export const saltOf = async (store: Store): Promise<string> => {
  const existing = await store.get('salt');
  if (existing !== undefined) return existing;
  const salt = randomSalt();
  await store.set('salt', salt);
  return salt;
};

export const nightOf = async (store: Store, dateKey: string): Promise<Night> =>
  getNight(dateKey, await saltOf(store));

export const todayKey = (now = new Date()): string => dateKeyOf(now);

const dayBefore = (key: string): string =>
  dateKeyOf(new Date(new Date(`${key}T00:00:00Z`).getTime() - 86_400_000));

export const nightInfo = (dateKey: string, today = todayKey()): NightInfo => ({
  dateKey,
  number: puzzleNumber(dateKey),
  tier: tierFor(dateKey),
  isToday: dateKey === today,
});

// ---------------------------------------------------------------------------
// Player records
// ---------------------------------------------------------------------------

type UserRecord = {
  lastDay: string | null;
  streak: number;
  bestStreak: number;
  cracked: number;
  plays: number;
  /** Outcome of each night played, by date; only the last few are kept. */
  days: Record<string, 'cracked' | 'busted'>;
};

const KEEP_DAYS = 14;

const emptyUser = (): UserRecord => ({
  lastDay: null,
  streak: 0,
  bestStreak: 0,
  cracked: 0,
  plays: 0,
  days: {},
});

export const titleFor = (cracked: number): string =>
  cracked >= 30
    ? 'Velvet Legend'
    : cracked >= 10
      ? 'Head of Door'
      : cracked >= 3
        ? 'Bouncer'
        : 'Rookie';

const keys = {
  play: (d: string, u: string) => `play:${d}:${u}`,
  user: (u: string) => `user:${u}`,
  stats: (d: string) => `stats:${d}`,
  board: (d: string) => `board:${d}`,
  commented: (d: string, u: string) => `commented:${d}:${u}`,
  finished: (d: string, u: string) => `finished:${d}:${u}`,
};

/** True for exactly one caller, even when requests race. */
const claimOnce = async (store: Store, key: string): Promise<boolean> => {
  try {
    return (await store.incrBy(key, 1)) === 1;
  } catch {
    // An older version stored '' or '1' here, which Redis cannot count on.
    const legacy = await store.get(key);
    const taken = legacy === '1';
    await store.set(key, taken ? '1' : '0');
    return taken ? false : (await store.incrBy(key, 1)) === 1;
  }
};

const readJson = async <T>(
  store: Store,
  key: string,
  fallback: () => T
): Promise<T> => {
  const raw = await store.get(key);
  if (!raw) return fallback();
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
};

/** Records saved by older versions lack newer fields; fill them with defaults. */
const readUser = async (
  store: Store,
  userKey: string
): Promise<UserRecord> => ({
  ...emptyUser(),
  ...(await readJson<Partial<UserRecord>>(
    store,
    keys.user(userKey),
    emptyUser
  )),
});

const keepRecent = (days: UserRecord['days']): UserRecord['days'] =>
  Object.fromEntries(
    Object.entries(days)
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .slice(0, KEEP_DAYS)
  );

const lastWeek = (u: UserRecord, today: string): DayMark[] => {
  const marks: DayMark[] = [];
  let d = today;
  for (let i = 0; i < 7; i++) {
    marks.unshift({ dateKey: d, outcome: u.days[d] ?? null });
    d = dayBefore(d);
  }
  return marks;
};

const toMe = (u: UserRecord, username: string | null, today: string): Me => {
  // A streak only counts if it reaches yesterday or today.
  const alive = u.lastDay === today || u.lastDay === dayBefore(today);
  return {
    username,
    streak: alive ? u.streak : 0,
    bestStreak: u.bestStreak,
    cracked: u.cracked,
    plays: u.plays,
    title: titleFor(u.cracked),
    week: lastWeek(u, today),
  };
};

// ---------------------------------------------------------------------------
// Stats and leaderboard
// ---------------------------------------------------------------------------

export const readStats = async (
  store: Store,
  dateKey: string
): Promise<NightStats> => {
  const raw = await store.hGetAll(keys.stats(dateKey));
  const histogram = Array.from({ length: LINE_LENGTH + 10 }, (_, i) =>
    Number(raw[`s${i}`] ?? 0)
  );
  return {
    plays: Number(raw.plays ?? 0),
    cracked: Number(raw.cracked ?? 0),
    histogram,
  };
};

/** Share of other players this result beat (busted beats nobody). */
const beatShare = (stats: NightStats, s: PlayState): number => {
  const others = stats.plays - 1;
  if (others <= 0 || s.outcome !== 'cracked') return 0;
  const mine = score(s);
  const crackedWorse = stats.histogram.reduce(
    (acc, n, i) => (i > mine ? acc + n : acc),
    0
  );
  const busted = stats.plays - stats.cracked;
  return Math.round(((crackedWorse + busted) / others) * 100);
};

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

export const toPublic = (s: PlayState, night: Night): PublicPlay => ({
  phase: s.phase,
  lineAt: s.lineAt,
  history: s.history,
  current: currentGuest(s, night.line),
  examAt: s.examAnswers.length,
  failedCalls: s.failedCalls,
  hints: hintsFor(night.rule).slice(0, s.hints),
  outcome: s.outcome,
  feedback: s.feedback,
});

export const shareTextFor = (night: Night, s: PlayState): string => {
  const head =
    s.outcome === 'cracked'
      ? `Not On The List #${night.number} 🚪 cracked in ${score(s)}`
      : `Not On The List #${night.number} 🚪 busted`;
  // A blank line: Reddit joins single newlines into one line.
  return `${head}\n\n${resultGrid(s)}`;
};

const endingFor = async (
  store: Store,
  night: Night,
  s: PlayState,
  userKey: string
): Promise<Ending | null> => {
  if (s.phase !== 'done') return null;
  const [stats, top, commented] = await Promise.all([
    readStats(store, night.dateKey),
    store.zLowest(keys.board(night.dateKey), 5),
    store.get(keys.commented(night.dateKey, userKey)),
  ]);
  const leaders: LeaderRow[] = top.map((r) => ({
    username: r.member,
    score: r.score,
  }));
  return {
    ruleText: describeRule(night.rule),
    score: score(s),
    grid: resultGrid(s),
    shareText: shareTextFor(night, s),
    beat: beatShare(stats, s),
    stats,
    leaders,
    commented: Number(commented ?? 0) > 0,
  };
};

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export type Who = { userKey: string; username: string | null };

/** Games saved by older versions lack newer fields; fill them with defaults. */
const loadPlay = async (
  store: Store,
  dateKey: string,
  userKey: string
): Promise<PlayState> => ({
  ...initialPlay(),
  ...(await readJson<Partial<PlayState>>(
    store,
    keys.play(dateKey, userKey),
    initialPlay
  )),
});

export const init = async (
  store: Store,
  dateKey: string,
  who: Who,
  today = todayKey()
): Promise<InitResponse> => {
  const night = await nightOf(store, dateKey);
  const [s, u] = await Promise.all([
    loadPlay(store, dateKey, who.userKey),
    readUser(store, who.userKey),
  ]);
  return {
    night: nightInfo(dateKey, today),
    play: toPublic(s, night),
    me: toMe(u, who.username, today),
    ending: await endingFor(store, night, s, who.userKey),
  };
};

export const splash = async (
  store: Store,
  dateKey: string,
  who: Who,
  today = todayKey()
): Promise<SplashResponse> => {
  const night = await nightOf(store, dateKey);
  const [s, u, stats] = await Promise.all([
    loadPlay(store, dateKey, who.userKey),
    readUser(store, who.userKey),
    readStats(store, dateKey),
  ]);
  return {
    night: nightInfo(dateKey, today),
    firstGuest: night.line[0]!,
    stats,
    me: toMe(u, who.username, today),
    myResult: s.outcome ? { outcome: s.outcome, score: score(s) } : null,
  };
};

export type Finished = { state: PlayState; me: Me; firstFinish: boolean };

/** Applies one move. Returns the new state, and records the result once. */
export const move = async (
  store: Store,
  dateKey: string,
  who: Who,
  req: MoveRequest,
  today = todayKey()
): Promise<MoveResponse & { finished: Finished | null }> => {
  const night = await nightOf(store, dateKey);
  const reduce = playReducer(night.rule, night.line);
  const before = await loadPlay(store, dateKey, who.userKey);

  let after: PlayState;
  if (req.type === 'callIt') {
    const seen = before.history.map((v) => ({
      guest: v.guest,
      admitted: v.admitted,
    }));
    const rng = seeded(
      `${dateKey}:exam:${who.userKey}:${before.failedCalls}:${before.lineAt}`
    );
    after = reduce(before, {
      type: 'callIt',
      exam: buildExam(rng, night.rule, seen),
    });
  } else {
    after = reduce(before, req);
  }
  await store.set(keys.play(dateKey, who.userKey), JSON.stringify(after));

  let u = await readUser(store, who.userKey);
  let finished: Finished | null = null;
  // Two racing requests can both see the night end; only one records it.
  if (
    before.phase !== 'done' &&
    after.phase === 'done' &&
    (await claimOnce(store, keys.finished(dateKey, who.userKey)))
  ) {
    u = await recordFinish(store, night, after, who, u, today);
    finished = {
      state: after,
      me: toMe(u, who.username, today),
      firstFinish: true,
    };
  }

  return {
    play: toPublic(after, night),
    ending: await endingFor(store, night, after, who.userKey),
    me: toMe(u, who.username, today),
    finished,
  };
};

const recordFinish = async (
  store: Store,
  night: Night,
  s: PlayState,
  who: Who,
  u: UserRecord,
  today: string
): Promise<UserRecord> => {
  const cracked = s.outcome === 'cracked';
  const statsKey = keys.stats(night.dateKey);
  await store.hIncrBy(statsKey, 'plays', 1);
  if (cracked) {
    await store.hIncrBy(statsKey, 'cracked', 1);
    await store.hIncrBy(statsKey, `s${Math.min(score(s), LINE_LENGTH + 9)}`, 1);
    if (who.username)
      await store.zAdd(keys.board(night.dateKey), who.username, score(s));
  } else {
    await store.hIncrBy(statsKey, BUSTED_BUCKET, 1);
  }

  const next: UserRecord = {
    ...u,
    plays: u.plays + 1,
    cracked: u.cracked + (cracked ? 1 : 0),
    days: keepRecent({
      ...u.days,
      [night.dateKey]: cracked ? 'cracked' : 'busted',
    }),
  };
  // Streaks follow the calendar: only tonight's list counts toward them.
  if (night.dateKey === today) {
    const continuing = u.lastDay === dayBefore(today) || u.lastDay === today;
    next.streak = cracked
      ? continuing
        ? u.streak + (u.lastDay === today ? 0 : 1)
        : 1
      : 0;
    next.bestStreak = Math.max(u.bestStreak, next.streak);
    next.lastDay = today;
  }
  await store.set(keys.user(who.userKey), JSON.stringify(next));
  return next;
};

/** Marks the result comment as posted. Returns false if it already was. */
export const claimComment = (
  store: Store,
  dateKey: string,
  userKey: string
): Promise<boolean> => claimOnce(store, keys.commented(dateKey, userKey));

/** Gives the claim back when posting the comment failed, so the player can retry. */
export const releaseComment = (
  store: Store,
  dateKey: string,
  userKey: string
): Promise<void> => store.set(keys.commented(dateKey, userKey), '0');

export const finishedState = async (
  store: Store,
  dateKey: string,
  userKey: string
): Promise<PlayState> => loadPlay(store, dateKey, userKey);
