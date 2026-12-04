import { Hono } from 'hono';
import { ensureNightPost } from '../core/post';

export const scheduler = new Hono();

/** Runs at 00:00 UTC every day (see devvit.json) and posts the new night. */
scheduler.post('/daily-post', async (c) => {
  try {
    const { id, created } = await ensureNightPost();
    console.log(`Daily post ${created ? 'created' : 'already existed'}: ${id}`);
    return c.json({ status: 'ok' }, 200);
  } catch (error) {
    console.error(`Daily post failed: ${error}`);
    return c.json({ status: 'error' }, 500);
  }
});
