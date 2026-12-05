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

// Old-style copy through a hidden textarea; works in iframes where the
// clipboard API is blocked, as long as it runs during the tap.
const copyWithTextarea = (text: string): boolean => {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  let ok: boolean;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
};

export const copyText = async (text: string): Promise<boolean> => {
  if (copyWithTextarea(text)) return true;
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
 * Reddit, after copying it to the clipboard. Returns what the
 * player should be told, or null if the sheet speaks for itself.
 */
export const shareResult = async (text: string): Promise<string | null> => {
  const withLink = `${text}

Can you work the door? ${postLink() ?? ''}`.trim();
  // Copy first, while we are still inside the tap, then offer the sheet.
  const copied = await copyText(withLink);
  if (!isLocalPreview()) {
    try {
      // Reddit's sheet shows its own "copied" toast, so we stay quiet.
      await showShareSheet({ title: 'Not On The List', text: withLink });
      return null;
    } catch {
      // no sheet: fall through and tell the player ourselves
    }
  }
  return copied ? 'Copied your result with a link' : withLink;
};
