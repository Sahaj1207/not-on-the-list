import { Hono, type Context as HonoContext } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  CommentResponse,
  ErrorResponse,
  InitResponse,
  MoveRequest,
  MoveResponse,
  SplashResponse,
} from '../../shared/api';
import {
  claimComment,
  finishedState,
  init,
  nightOf,
  move,
  releaseComment,
  shareTextFor,
  splash,
  todayKey,
  type Who,
} from '../../shared/game/service';
import { redisStore } from '../core/store';

export const api = new Hono();

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** The night a post belongs to; posts store it in postData when created. */
const postDateKey = (): string => {
  const key = context.postData?.dateKey;
  return typeof key === 'string' && DATE_KEY.test(key) ? key : todayKey();
};

const whoAmI = async (): Promise<Who | null> => {
  if (!context.userId) return null;
  const username = (await reddit.getCurrentUsername()) ?? null;
  return { userKey: context.userId, username };
};

const fail = (c: HonoContext, status: 400 | 401 | 500, message: string) =>
  c.json<ErrorResponse>({ status: 'error', message }, status);

api.get('/splash', async (c) => {
  try {
    const who = (await whoAmI()) ?? { userKey: 'anon', username: null };
    return c.json<SplashResponse>(await splash(redisStore, postDateKey(), who));
  } catch (e) {
    console.error('splash failed', e);
    return fail(c, 500, 'Could not load tonight');
  }
});

api.get('/init', async (c) => {
  const who = await whoAmI();
  if (!who) return fail(c, 401, 'Log in to work the door');
  try {
    return c.json<InitResponse>(await init(redisStore, postDateKey(), who));
  } catch (e) {
    console.error('init failed', e);
    return fail(c, 500, 'Could not load tonight');
  }
});

const isMove = (b: unknown): b is MoveRequest => {
  if (typeof b !== 'object' || b === null || !('type' in b)) return false;
  const t = (b as { type: unknown }).type;
  if (t === 'callIt' || t === 'hint') return true;
  return (
    (t === 'judge' || t === 'answer') &&
    typeof (b as { said?: unknown }).said === 'boolean'
  );
};

api.post('/move', async (c) => {
  const who = await whoAmI();
  if (!who) return fail(c, 401, 'Log in to work the door');
  const body: unknown = await c.req.json().catch(() => null);
  if (!isMove(body)) return fail(c, 400, 'Bad move');
  try {
    const dateKey = postDateKey();
    const res = await move(redisStore, dateKey, who, body);
    if (res.finished && dateKey === todayKey() && who.username) {
      await setFlair(who.username, res.me.title, res.me.streak);
    }
    return c.json<MoveResponse>({
      play: res.play,
      ending: res.ending,
      me: res.me,
    });
  } catch (e) {
    console.error('move failed', e);
    return fail(c, 500, 'The door jammed. Try again.');
  }
});

/** Posts the player's spoiler-free result as a comment, as the player. */
api.post('/comment', async (c) => {
  const who = await whoAmI();
  if (!who || !context.postId) return fail(c, 401, 'Log in to comment');
  const postId = context.postId;
  const dateKey = postDateKey();
  try {
    const state = await finishedState(redisStore, dateKey, who.userKey);
    if (state.phase !== 'done') return fail(c, 400, 'Finish the night first');
    if (!(await claimComment(redisStore, dateKey, who.userKey)))
      return c.json<CommentResponse>({ ok: false, message: 'Already posted' });
    try {
      await reddit.submitComment({
        id: postId,
        text: shareTextFor(await nightOf(redisStore, dateKey), state),
        runAs: 'USER',
      });
    } catch (e) {
      await releaseComment(redisStore, dateKey, who.userKey);
      throw e;
    }
    return c.json<CommentResponse>({
      ok: true,
      message: 'Posted to the comments!',
    });
  } catch (e) {
    console.error('comment failed', e);
    return fail(c, 500, 'Could not post the comment');
  }
});

/** Shows the player's door title and streak next to their name. */
const setFlair = async (username: string, title: string, streak: number) => {
  if (!context.subredditName) return;
  try {
    await reddit.setUserFlair({
      subredditName: context.subredditName,
      username,
      text: streak > 1 ? `🚪 ${title} · 🔥${streak}` : `🚪 ${title}`,
      backgroundColor: '#2e1d52',
      textColor: 'light',
    });
  } catch (e) {
    // Flair needs the app to have flair permissions; the game works without it.
    console.warn('flair failed', e);
  }
};
