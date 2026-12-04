import {
  canRunAsUser,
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
  if (isLocalPreview()) window.location.href = `game.html${window.location.search}`;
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
