import { EXAM_LENGTH, LINE_LENGTH } from './daily.ts';
import type { Guest } from './guest.ts';
import { HINT_PENALTY, hintsFor, MAX_HINTS } from './hints.ts';
import { admits, type Rule } from './rules.ts';

// The rules of a night, as a pure reducer so the client can play it and the
// server can later replay the same moves to verify a score.

export const MIN_GUESTS_BEFORE_CALL = 3;
export const FAILED_CALL_PENALTY = 3;
export const MAX_FAILED_CALLS = 3;

export type Verdict = {
  guest: Guest;
  admitted: boolean; // the truth
  said: boolean; // what the player chose
  source: 'line' | 'exam';
};

export type Feedback =
  | { kind: 'right'; admitted: boolean }
  | { kind: 'wrong'; admitted: boolean }
  | { kind: 'examFailed'; wrong: number }
  | { kind: 'hint'; text: string }
  | null;

export type PlayState = {
  phase: 'line' | 'exam' | 'done';
  lineAt: number; // how many line guests have been judged
  history: Verdict[]; // evidence shown on the board
  exam: Guest[];
  examAnswers: boolean[];
  failedCalls: number;
  /** Hints taken; each costs HINT_PENALTY guests. */
  hints: number;
  outcome: 'cracked' | 'busted' | null;
  feedback: Feedback;
};

export const initialPlay = (): PlayState => ({
  phase: 'line',
  lineAt: 0,
  history: [],
  exam: [],
  examAnswers: [],
  failedCalls: 0,
  hints: 0,
  outcome: null,
  feedback: null,
});

export type PlayAction =
  | { type: 'judge'; said: boolean }
  | { type: 'callIt'; exam: Guest[] }
  | { type: 'answer'; said: boolean }
  | { type: 'hint' };

export const currentGuest = (
  s: PlayState,
  line: readonly Guest[]
): Guest | null => {
  if (s.phase === 'line') return line[s.lineAt] ?? null;
  if (s.phase === 'exam') return s.exam[s.examAnswers.length] ?? null;
  return null;
};

export const canCallIt = (s: PlayState): boolean =>
  s.phase === 'line' && s.lineAt >= MIN_GUESTS_BEFORE_CALL;

/** Lower is better: guests needed, plus penalties for failed calls and hints. */
export const score = (s: PlayState): number =>
  s.lineAt + s.failedCalls * FAILED_CALL_PENALTY + s.hints * HINT_PENALTY;

export const canTakeHint = (s: PlayState): boolean =>
  s.phase === 'line' && s.hints < MAX_HINTS;

/** True once the line is used up and the player must take the exam. */
export const lineExhausted = (s: PlayState): boolean => s.lineAt >= LINE_LENGTH;

export const playReducer =
  (rule: Rule, line: readonly Guest[]) =>
  (s: PlayState, a: PlayAction): PlayState => {
    switch (a.type) {
      case 'judge': {
        if (s.phase !== 'line') return s;
        const guest = line[s.lineAt];
        if (!guest) return s;
        const admitted = admits(rule, guest);
        return {
          ...s,
          lineAt: s.lineAt + 1,
          history: [
            ...s.history,
            { guest, admitted, said: a.said, source: 'line' },
          ],
          feedback: { kind: a.said === admitted ? 'right' : 'wrong', admitted },
        };
      }
      case 'hint': {
        if (!canTakeHint(s)) return s;
        const text = hintsFor(rule)[s.hints] ?? '';
        return { ...s, hints: s.hints + 1, feedback: { kind: 'hint', text } };
      }
      case 'callIt': {
        if (s.phase !== 'line' || s.lineAt < MIN_GUESTS_BEFORE_CALL) return s;
        if (a.exam.length !== EXAM_LENGTH) return s;
        return {
          ...s,
          phase: 'exam',
          exam: a.exam,
          examAnswers: [],
          feedback: null,
        };
      }
      case 'answer': {
        if (s.phase !== 'exam') return s;
        const answers = [...s.examAnswers, a.said];
        if (answers.length < s.exam.length)
          return { ...s, examAnswers: answers };

        const verdicts: Verdict[] = s.exam.map((guest, i) => ({
          guest,
          admitted: admits(rule, guest),
          said: answers[i] ?? false,
          source: 'exam',
        }));
        const wrong = verdicts.filter((v) => v.admitted !== v.said).length;
        if (wrong === 0)
          return {
            ...s,
            phase: 'done',
            outcome: 'cracked',
            examAnswers: answers,
            feedback: null,
          };

        const failedCalls = s.failedCalls + 1;
        const out = failedCalls >= MAX_FAILED_CALLS || lineExhausted(s);
        return {
          ...s,
          phase: out ? 'done' : 'line',
          outcome: out ? 'busted' : null,
          failedCalls,
          // A failed exam still teaches something: its guests join the board.
          history: [...s.history, ...verdicts],
          exam: [],
          examAnswers: [],
          feedback: { kind: 'examFailed', wrong },
        };
      }
    }
  };

/** Spoiler-free result line for sharing, e.g. "🟩🟥🟩 · 🔑". */
export const resultGrid = (s: PlayState): string => {
  const marks = s.history
    .filter((v) => v.source === 'line')
    .map((v) => (v.said === v.admitted ? '🟩' : '🟥'))
    .join('');
  const calls =
    '💡'.repeat(s.hints) +
    '💥'.repeat(s.failedCalls) +
    (s.outcome === 'cracked' ? '🔑' : '');
  return `${marks} ${calls}`.trim();
};
