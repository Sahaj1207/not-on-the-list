import {
  canRunAsUser,
  context,
  showShareSheet,
  requestExpandedMode,
  showLoginPrompt,
  showToast,
} from '@devvit/web/client';
import { isLocalPreview } from './backend';

// Thin wrappers over Devvit's client effects, with local-preview fallbacks.

export const toast = (text: string, fallback: (t: string) => void): void => {
  if (isLocalPreview()) fallback(text);
  else showToast(text);
};

export const openGame = (e: MouseEvent): void => {
  if (isLocalPreview())
    window.location.href = `game.html${window.location.search}`;
  else requestExpandedMode(e, 'game');
};

export const askToLogIn = (): void => {
  if (!isLocalPreview()) showLoginPrompt();
};

/** Asks the player (once) to let the app comment for them. */
export const mayCommentAsUser = async (e: Event): Promise<boolean> =>
  isLocalPreview() ? true : canRunAsUser(e);

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/** A link to this post, for sharing outside Reddit's own share sheet. */
export const postLink = (): string | null => {
  if (isLocalPreview()) return window.location.href;
  const { postId, subredditName } = context;
  return postId && subredditName
    ? `https://www.reddit.com/r/${subredditName}/comments/${postId.replace(/^t3_/, '')}/`
    : null;
};

/**
 * Shares the result with a link to tonight's post: the phone's share sheet on
 * Reddit (which copies on desktop), the browser's elsewhere. Returns what the
 * player should be told, or null if the sheet speaks for itself.
 */
export const shareResult = async (text: string): Promise<string | null> => {
  if (!isLocalPreview()) {
    await showShareSheet({ title: 'Not On The List', text });
    return null;
  }
  const withLink = `${text}

Can you work the door? ${postLink() ?? ''}`.trim();
  return (await copyText(withLink))
    ? 'Copied your result with a link'
    : withLink;
};
