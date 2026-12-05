import type {
  CommentResponse,
  InitResponse,
  MoveRequest,
  MoveResponse,
  SplashResponse,
} from '../../shared/api';

// The client talks to a Backend. On Reddit that is the Devvit server; in the
// local preview it is the same game service running in the page.

export type Backend = {
  splash(): Promise<SplashResponse>;
  init(): Promise<InitResponse>;
  move(m: MoveRequest): Promise<MoveResponse>;
  comment(): Promise<CommentResponse>;
};

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const call = async <T>(path: string, body?: unknown): Promise<T> => {
  const res = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof data === 'object' && data && 'message' in data
        ? String(data.message)
        : `HTTP ${res.status}`;
    throw new HttpError(res.status, message);
  }
  return data as T;
};

const remote: Backend = {
  splash: () => call('splash'),
  init: () => call('init'),
  move: (m) => call('move', m),
  comment: () => call('comment', {}),
};

export const isLocalPreview = (): boolean =>
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

let chosen: Promise<Backend> | null = null;

/**
 * The backend for this page. The local one is loaded only in the preview, so
 * the puzzle generator is never part of what players download from Reddit.
 */
export const getBackend = (): Promise<Backend> => {
  chosen ??= isLocalPreview()
    ? import('./localBackend').then((m) => m.localBackend())
    : Promise.resolve(remote);
  return chosen;
};
