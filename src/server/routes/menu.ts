import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { ensureNightPost, postUrl } from '../core/post';

export const menu = new Hono();

menu.post('/post-tonight', async (c) => {
  try {
    const { id, created } = await ensureNightPost();
    return c.json<UiResponse>(
      created
        ? { navigateTo: postUrl(id) }
        : {
            showToast: "Tonight's list is already posted.",
            navigateTo: postUrl(id),
          },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create the post' }, 400);
  }
});
