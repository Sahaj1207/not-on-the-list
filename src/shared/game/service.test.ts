import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from './memoryStore.ts';
import {
  claimComment,
  getNight,
  init,
  move,
  releaseComment,
  type Who,
} from './service.ts';
import { admits } from './rules.ts';

const D1 = '2026-12-08';

const freshStore = () => {
  const s = memoryStore();
  void s.set('salt', '');
  return s;
};
const D2 = '2026-12-09';

/** Plays a night perfectly, calling it after `callAt` guests. */
const playPerfect = async (
  store: ReturnType<typeof freshStore>,
  dateKey: string,
  who: Who,
  callAt: number
) => {
  const night = getNight(dateKey);
  for (let i = 0; i < callAt; i++)
    await move(
      store,
      dateKey,
      who,
      { type: 'judge', said: admits(night.rule, night.line[i]!) },
      dateKey
    );
  let res = await move(store, dateKey, who, { type: 'callIt' }, dateKey);
  while (res.play.phase === 'exam') {
    const g = res.play.current!;
    res = await move(
      store,
      dateKey,
      who,
      { type: 'answer', said: admits(night.rule, g) },
      dateKey
    );
  }
  return res;
};

test('a fresh player sees the first guest and no secrets', async () => {
  const store = freshStore();
  const r = await init(store, D1, { userKey: 'u1', username: 'alice' }, D1);
  assert.equal(r.play.phase, 'line');
  assert.deepEqual(r.play.current, getNight(D1).line[0]);
  assert.equal(r.ending, null);
  assert.ok(!JSON.stringify(r).includes('"rule"'));
});

test('cracking a night records score, leaderboard and streak', async () => {
  const store = freshStore();
  const alice = { userKey: 'u1', username: 'alice' };
  const bob = { userKey: 'u2', username: 'bob' };
  const a = await playPerfect(store, D1, alice, 8);
  assert.equal(a.play.outcome, 'cracked');
  assert.equal(a.ending?.score, 8);
  assert.equal(a.me.streak, 1);
  assert.equal(a.finished?.firstFinish, true);

  const b = await playPerfect(store, D1, bob, 5);
  assert.equal(b.ending?.beat, 100); // bob beat alice
  assert.deepEqual(
    b.ending?.leaders.map((l) => l.username),
    ['bob', 'alice']
  );
  assert.equal(b.ending?.stats.plays, 2);

  // Moves after the end change nothing and do not record twice.
  const again = await move(store, D1, bob, { type: 'judge', said: true }, D1);
  assert.equal(again.finished, null);
  assert.equal(again.ending?.stats.plays, 2);

  // Next day continues the streak.
  const a2 = await playPerfect(store, D2, alice, 6);
  assert.equal(a2.me.streak, 2);
});

test('three wrong calls bust the player and reset the streak', async () => {
  const store = freshStore();
  const who = { userKey: 'u3', username: 'carol' };
  await playPerfect(store, D1, who, 6);
  const night = getNight(D2);
  for (let i = 0; i < 3; i++)
    await move(store, D2, who, { type: 'judge', said: true }, D2);
  let res;
  for (let call = 0; call < 3; call++) {
    res = await move(store, D2, who, { type: 'callIt' }, D2);
    while (res.play.phase === 'exam') {
      const g = res.play.current!;
      res = await move(
        store,
        D2,
        who,
        { type: 'answer', said: !admits(night.rule, g) },
        D2
      );
    }
  }
  assert.equal(res!.play.outcome, 'busted');
  assert.equal(res!.me.streak, 0);
  assert.equal(res!.ending?.stats.plays, 1);
});

test('each community gets its own secret salt', async () => {
  const { saltOf } = await import('./service.ts');
  const a = memoryStore();
  const b = memoryStore();
  const sa = await saltOf(a);
  assert.ok(sa.length > 8);
  assert.equal(await saltOf(a), sa);
  assert.notEqual(await saltOf(b), sa);
  assert.notDeepEqual(getNight(D1, sa).line, getNight(D1).line);
});

test('a final answer sent twice at once is recorded once', async () => {
  const store = freshStore();
  const who = { userKey: 'u9', username: 'dave' };
  const night = getNight(D1);
  for (let i = 0; i < 6; i++)
    await move(
      store,
      D1,
      who,
      { type: 'judge', said: admits(night.rule, night.line[i]!) },
      D1
    );
  let res = await move(store, D1, who, { type: 'callIt' }, D1);
  while (res.play.examAt < 5)
    res = await move(
      store,
      D1,
      who,
      { type: 'answer', said: admits(night.rule, res.play.current!) },
      D1
    );
  const last = {
    type: 'answer' as const,
    said: admits(night.rule, res.play.current!),
  };
  const [x, y] = await Promise.all([
    move(store, D1, who, last, D1),
    move(store, D1, who, last, D1),
  ]);
  assert.equal([x.finished, y.finished].filter(Boolean).length, 1);
  const after = await init(store, D1, who, D1);
  assert.equal(after.ending?.stats.plays, 1);
  assert.equal(after.me.streak, 1);
});

test('a comment can be claimed once, and again after a failed post', async () => {
  const store = freshStore();
  const both = await Promise.all([
    claimComment(store, D1, 'u1'),
    claimComment(store, D1, 'u1'),
  ]);
  assert.deepEqual(both.sort(), [false, true]);
  await releaseComment(store, D1, 'u1');
  assert.equal(await claimComment(store, D1, 'u1'), true);
});

test('a blank marker left by an older version does not block the comment', async () => {
  const store = freshStore();
  await store.set('commented:2026-12-08:u1', '');
  assert.equal(await claimComment(store, D1, 'u1'), true);
  assert.equal(await claimComment(store, D1, 'u1'), false);
  await store.set('commented:2026-12-08:u2', '1');
  assert.equal(await claimComment(store, D1, 'u2'), false);
});

test('hints cost 2 guests each, stop at 2 and show in the grid', async () => {
  const store = freshStore();
  const who = { userKey: 'u7', username: 'erin' };
  const night = getNight(D1);
  let r = await move(store, D1, who, { type: 'hint' }, D1);
  assert.equal(r.play.hints.length, 1);
  assert.match(r.play.hints[0]!, /^It's about /);
  assert.equal(r.play.feedback?.kind, 'hint');
  await move(store, D1, who, { type: 'hint' }, D1);
  r = await move(store, D1, who, { type: 'hint' }, D1); // a third is refused
  assert.equal(r.play.hints.length, 2);
  for (let i = 0; i < 5; i++)
    await move(
      store,
      D1,
      who,
      { type: 'judge', said: admits(night.rule, night.line[i]!) },
      D1
    );
  r = await move(store, D1, who, { type: 'callIt' }, D1);
  assert.equal(
    (await move(store, D1, who, { type: 'hint' }, D1)).play.hints.length,
    2
  ); // none in the exam
  while (r.play.phase === 'exam')
    r = await move(
      store,
      D1,
      who,
      { type: 'answer', said: admits(night.rule, r.play.current!) },
      D1
    );
  assert.equal(r.ending?.score, 5 + 2 * 2);
  assert.ok(r.ending?.grid.includes('💡💡'));
});

test('a game saved before hints existed still loads', async () => {
  const store = freshStore();
  const old = {
    phase: 'line',
    lineAt: 2,
    history: [],
    exam: [],
    examAnswers: [],
    failedCalls: 0,
    outcome: null,
    feedback: null,
  };
  await store.set(`play:${D1}:u8`, JSON.stringify(old));
  const r = await init(store, D1, { userKey: 'u8', username: 'finn' }, D1);
  assert.deepEqual(r.play.hints, []);
  assert.equal(r.play.lineAt, 2);
});

test('the week strip and totals follow the nights played', async () => {
  const store = freshStore();
  const who = { userKey: 'u10', username: 'gus' };
  await playPerfect(store, D1, who, 6);
  const r = await playPerfect(store, D2, who, 6);
  assert.equal(r.me.plays, 2);
  assert.equal(r.me.week.length, 7);
  assert.deepEqual(r.me.week.slice(-2), [
    { dateKey: D1, outcome: 'cracked' },
    { dateKey: D2, outcome: 'cracked' },
  ]);
  assert.equal(r.me.week[0]!.outcome, null);
});
