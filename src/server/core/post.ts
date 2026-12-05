import { context, reddit, redis } from '@devvit/web/server';
import { puzzleNumber, tierFor, TIER_NAMES } from '../../shared/game/daily';
import { todayKey } from '../../shared/game/service';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const titleFor = (dateKey: string): string => {
  const day = WEEKDAYS[new Date(`${dateKey}T00:00:00Z`).getUTCDay()];
  return `Not On The List #${puzzleNumber(dateKey)} · ${day} (${TIER_NAMES[tierFor(dateKey)]}): who gets in tonight?`;
};

/**
 * Creates the post for a night, once. The cron job, the install trigger and
 * the moderator menu all go through here, so no night gets two posts.
 */
export const ensureNightPost = async (
  dateKey = todayKey()
): Promise<{ id: string; created: boolean }> => {
  const marker = `nightpost:${dateKey}`;
  const existing = await redis.get(marker);
  if (existing) return { id: existing, created: false };

  const post = await reddit.submitCustomPost({
    title: titleFor(dateKey),
    postData: { dateKey },
    textFallback: {
      text: 'Not On The List is a daily deduction game. Open this post on new Reddit or the app to play.',
    },
  });
  await redis.set(marker, post.id);
  return { id: post.id, created: true };
};

export const postUrl = (id: string): string =>
  `https://reddit.com/r/${context.subredditName}/comments/${id.replace(/^t3_/, '')}`;
