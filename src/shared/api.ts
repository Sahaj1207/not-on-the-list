import type { Tier } from './game/daily.ts';
import type { Guest } from './game/guest.ts';
import type { Feedback, Verdict } from './game/play.ts';

// Everything the client and server say to each other. The secret rule never
// leaves the server until the night is over.

export type NightInfo = {
  dateKey: string;
  number: number;
  tier: Tier;
  isToday: boolean;
};

/** What the player may see of their game. No future verdicts, no rule. */
export type PublicPlay = {
  phase: 'line' | 'exam' | 'done';
  lineAt: number;
  history: Verdict[];
  current: Guest | null;
  examAt: number;
  failedCalls: number;
  /** The hints taken so far, in words. */
  hints: string[];
  outcome: 'cracked' | 'busted' | null;
  feedback: Feedback;
};

export type NightStats = {
  plays: number;
  cracked: number;
  /** How many players cracked it in each number of guests (index = guests). */
  histogram: number[];
};

export type LeaderRow = { username: string; score: number };

/** One day in the player's recent history; outcome null = not played. */
export type DayMark = { dateKey: string; outcome: 'cracked' | 'busted' | null };

export type Me = {
  username: string | null;
  streak: number;
  bestStreak: number;
  cracked: number;
  /** Nights finished, cracked or busted. */
  plays: number;
  title: string;
  /** The last 7 days, oldest first, ending today. */
  week: DayMark[];
};

export type Ending = {
  ruleText: string;
  score: number;
  grid: string;
  shareText: string;
  /** Share of tonight's players this score beat, 0–100. */
  beat: number;
  stats: NightStats;
  leaders: LeaderRow[];
  commented: boolean;
};

export type InitResponse = {
  night: NightInfo;
  play: PublicPlay;
  me: Me;
  ending: Ending | null;
};

export type SplashResponse = {
  night: NightInfo;
  firstGuest: Guest;
  stats: NightStats;
  me: Me;
  myResult: { outcome: 'cracked' | 'busted'; score: number } | null;
};

export type MoveRequest =
  | { type: 'judge'; said: boolean }
  | { type: 'callIt' }
  | { type: 'answer'; said: boolean }
  | { type: 'hint' };

export type MoveResponse = { play: PublicPlay; ending: Ending | null; me: Me };

export type CommentResponse = { ok: boolean; message: string };

export type ErrorResponse = { status: 'error'; message: string };
