import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guestKey } from './guest.ts';
import { seeded } from './random.ts';
import { admits, describeRule } from './rules.ts';
import {
  buildExam,
  EXAM_LENGTH,
  LINE_LENGTH,
  nightFor,
  puzzleNumber,
  rivals,
  tierFor,
  type Seen,
  WRONG_THRESHOLD,
} from './daily.ts';

const days = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)
  );

test('numbering and weekly difficulty', () => {
  assert.equal(puzzleNumber('2026-12-01'), 1);
  assert.equal(puzzleNumber('2026-12-09'), 9);
  assert.equal(tierFor('2026-12-07'), 1); // Monday
  assert.equal(tierFor('2026-12-12'), 4); // Saturday
});

test('the same date always gives the same night', () => {
  const a = nightFor('2026-12-09');
  const b = nightFor('2026-12-09');
  assert.deepEqual(a, b);
  assert.notDeepEqual(nightFor('2026-12-10').line, a.line);
});

test('every night over two months is fair', () => {
  for (const key of days(60)) {
    const night = nightFor(key);
    const { rule, line } = night;
    const label = `${key} ${describeRule(rule)}`;

    assert.equal(line.length, LINE_LENGTH, label);
    assert.equal(new Set(line.map(guestKey)).size, LINE_LENGTH, label);

    const ins = line.filter((g) => admits(rule, g)).length;
    assert.ok(ins >= 6 && ins <= 10, `${label}: ${ins} of 16 let in`);

    // Seeing the whole line must narrow things down a lot.
    const seen: Seen[] = line.map((g) => ({
      guest: g,
      admitted: admits(rule, g),
    }));
    const left = rivals(rule, seen, WRONG_THRESHOLD).length;
    assert.equal(left, 0, `${label}: ${left} rival rules left after the line`);

    // Calling it at any point: the exam must catch every rival rule that is
    // still standing, so a wrong theory cannot pass.
    for (const at of [3, 6, 10, 16]) {
      const so = seen.slice(0, at);
      const exam = buildExam(seeded(`${key}:${at}`), rule, so);
      assert.equal(exam.length, EXAM_LENGTH, label);
      const yes = exam.filter((g) => admits(rule, g)).length;
      assert.ok(
        yes >= 1 && yes <= EXAM_LENGTH - 1,
        `${label}: exam has ${yes} ins`
      );
      const full: Seen[] = [
        ...so,
        ...exam.map((g) => ({ guest: g, admitted: admits(rule, g) })),
      ];
      const survivors = rivals(rule, full, WRONG_THRESHOLD);
      if (at >= 6)
        assert.equal(
          survivors.length,
          0,
          `${label}: after ${at} guests, rival survives exam: ${survivors[0] && describeRule(survivors[0].rule)}`
        );
    }
  }
});

test('hints name what the rule is about, never the answer', async () => {
  const { hintsFor } = await import('./hints.ts');
  const { VALUE_WORDS } = await import('./guest.ts');
  const words = Object.values(VALUE_WORDS)
    .flatMap((m) => Object.values(m))
    .filter((w) => w.length > 3);
  for (let d = 1; d <= 28; d++) {
    const key = `2026-12-${String(d).padStart(2, '0')}`;
    const hints = hintsFor(nightFor(key).rule);
    assert.equal(hints.length, 2);
    for (const h of hints)
      for (const w of words)
        assert.ok(
          !h.toLowerCase().includes(w.toLowerCase()),
          `${key}: "${h}" gives away "${w}"`
        );
  }
});
